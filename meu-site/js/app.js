// 🔴 CONFIGURAÇÃO SUPABASE
const SUPABASE_URL = 'https://nkkwfcmpasytjloiiujd.supabase.co'; // Substitua com sua URL
const SUPABASE_KEY = 'sb_publishable_VOFIL_RmrwsxrR1wFMSRMw_p2HfMG6R'; // Substitua com sua Key
const supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ==========================
// FUNÇÕES
// ==========================
async function login() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const msg = document.getElementById("msg");

  if (!email || !password) {
    msg.textContent = "Preencha email e senha";
    return;
  }

  // Fazendo login com o Supabase
  const { user, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    msg.textContent = "Login inválido";
    console.log("Erro de login:", error);
  } else {
    console.log("Login bem-sucedido!");
    window.location.href = "dashboard.html";  // Redirecionamento para a dashboard
  }
}

async function logout() {
  await supabase.auth.signOut();
  window.location.href = "index.html";  // Redireciona para o login
}

async function uploadPDF() {
  const fileInput = document.getElementById("pdfFile");
  const file = fileInput.files[0];
  const msg = document.getElementById("msg");

  if (!file) {
    msg.textContent = "Selecione um arquivo PDF";
    return;
  }

  // Gerando um caminho único para o arquivo
  const filePath = `pdfs/${Date.now()}-${file.name}`;

  // 1. Fazendo o upload do arquivo para o Supabase Storage
  const { data, error: uploadError } = await supabase.storage.from('pdfs').upload(filePath, file);

  if (uploadError) {
    msg.textContent = "Erro no upload: " + uploadError.message;
    console.error(uploadError);
    return;
  }

  console.log("Arquivo carregado com sucesso:", data);

  // 2. Inserindo o registro na tabela "documents" no Supabase
  const { error: insertError } = await supabase.from('documents').insert([
    {
      title: file.name,
      file_path: data.path,  // Caminho do arquivo no Storage
      created_at: new Date()
    }
  ]);

  if (insertError) {
    msg.textContent = "Erro ao salvar no banco de dados: " + insertError.message;
    console.error(insertError);
    return;
  }

  msg.textContent = "Documento enviado com sucesso!";
  fileInput.value = "";  // Limpa o input de arquivo
  loadPDFs();  // Atualiza a lista de PDFs
}

async function loadPDFs() {
  const list = document.getElementById("pdfList");
  if (!list) return;
  list.innerHTML = "";

  // Carregando documentos da tabela "documents"
  const { data: documents, error } = await supabase.from('documents').select("*").order("created_at", { ascending: false });
  
  if (error) {
    console.error("Erro ao carregar PDFs:", error);
    return;
  }

  // Exibindo os PDFs na página
  for (const doc of documents) {
    const { data: signedData, error: urlError } = await supabase.storage.from('pdfs').createSignedUrl(doc.file_path, 60);  // Gera uma URL assinada
    if (urlError) {
      console.error("Erro ao obter URL do arquivo:", urlError);
      continue;
    }

    // Criando o item de lista
    const li = document.createElement("li");
    li.innerHTML = `<a href="${signedData.signedUrl}" target="_blank">${doc.title}</a>`;
    list.appendChild(li);
  }
}

async function checkAuth() {
  const { data: session } = await supabase.auth.getSession();

  if (!session) {
    window.location.href = "index.html";  // Se não estiver autenticado, redireciona para o login
  }
}

// ==========================
// EXPOR FUNÇÕES PARA HTML
// ==========================
window.login = login;
window.logout = logout;
window.uploadPDF = uploadPDF;

// ==========================
// INICIALIZAÇÃO AUTOMÁTICA DA DASHBOARD
// ==========================
if (window.location.pathname.includes("dashboard")) {
  checkAuth();
  loadPDFs();
}
