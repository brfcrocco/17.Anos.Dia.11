// ==========================================
// 1. CONFIGURAÇÕES INICIAIS
// ==========================================
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// PREENCHA AQUI COM OS SEUS DADOS DO SUPABASE:
const SUPABASE_URL = "https://rpptynbiouivbrloonhh.supabase.co"; // Sua URL
const SUPABASE_ANON_KEY = "sb_publishable_nN5UGbd55X8CHcq0HAKzvQ_N_jkKHAr"; // Sua Publishable key

// PREENCHA AQUI COM OS SEUS DADOS DO CLOUDINARY:
const CLOUDINARY_CLOUD_NAME = "fvjp84ck";
const CLOUDINARY_UPLOAD_PRESET = "mural_dia11";

// Inicializa o Supabase
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ==========================================
// 2. VARIÁVEIS GLOBAIS E CONTROLE DE TELAS
// ==========================================
let usuarioLogado = "";
let isAdmin = false;
let postsCache = [];

const screens = document.querySelectorAll('.screen');
function showScreen(screenId) {
    screens.forEach(screen => screen.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

// ==========================================
// 3. LÓGICA DE LOGIN
// ==========================================
const formLogin = document.getElementById('form-login');
const inputNome = document.getElementById('input-nome');
const inputSenha = document.getElementById('input-senha');
const btnEntrar = document.getElementById('btn-entrar');

formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nome = inputNome.value.trim();
    const senha = inputSenha.value.trim();

    if (senha === "Crocco") {
        usuarioLogado = nome;
        isAdmin = true;
        showScreen('tela-admin');
        return;
    }

    if (senha === "dia11") {
        btnEntrar.innerText = "Verificando...";
        btnEntrar.disabled = true;

        try {
            // Verifica no Supabase se o nome já foi usado
            const { data, error } = await supabase
                .from('posts')
                .select('autor')
                .ilike('autor', nome); // 'ilike' ignora maiúsculas/minúsculas

            if (error) throw error;

            if (data.length > 0) {
                alert("Este nome já realizou uma postagem! Só é permitida uma por usuário.");
            } else {
                usuarioLogado = nome;
                isAdmin = false;
                showScreen('tela-menu');
            }
        } catch (error) {
            console.error("Erro no login:", error);
            alert("Erro de conexão. Tente novamente.");
        } finally {
            btnEntrar.innerText = "Entrar";
            btnEntrar.disabled = false;
        }
    } else {
        alert("Senha incorreta! Tente novamente.");
    }
});

// ==========================================
// 4. NAVEGAÇÃO DO MENU
// ==========================================
document.getElementById('btn-nova-postagem').addEventListener('click', () => {
    showScreen('tela-regras');
});

document.getElementById('btn-ver-mural').addEventListener('click', async () => {
    showScreen('tela-mural');
    await renderizarMural();
});

document.getElementById('btn-entendi').addEventListener('click', () => {
    showScreen('tela-criar');
});

document.getElementById('btn-voltar-mural').addEventListener('click', () => {
    formLogin.reset();
    showScreen('tela-login');
});

// ==========================================
// 5. CRIAR POSTAGEM E COMPRIMIR FOTO
// ==========================================
const inputFoto = document.getElementById('input-foto');
const previewFoto = document.getElementById('preview-foto');
let base64Image = "";

document.getElementById('btn-selecionar-foto').addEventListener('click', () => {
    inputFoto.click();
});

inputFoto.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function (event) {
            const img = new Image();
            img.onload = function () {
                const canvas = document.createElement('canvas');
                const MAX_SIZE = 800;
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > MAX_SIZE) { height *= MAX_SIZE / width; width = MAX_SIZE; }
                } else {
                    if (height > MAX_SIZE) { width *= MAX_SIZE / height; height = MAX_SIZE; }
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                base64Image = canvas.toDataURL('image/jpeg', 0.7);
                previewFoto.src = base64Image;
                previewFoto.style.display = 'block';
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    }
});

// ==========================================
// 6. CONFIRMAR POSTAGEM (SUPABASE + CLOUDINARY)
// ==========================================
document.getElementById('btn-confirmar-postagem').addEventListener('click', async () => {
    const mensagem = document.getElementById('input-mensagem').value.trim();

    if (!base64Image) {
        alert("Por favor, selecione uma foto.");
        return;
    }
    if (!mensagem) {
        alert("Por favor, escreva uma mensagem.");
        return;
    }

    const btn = document.getElementById('btn-confirmar-postagem');
    btn.innerText = "Enviando... Aguarde.";
    btn.disabled = true;

    try {
        // 1. Envia a imagem para o Cloudinary
        const formData = new FormData();
        formData.append('file', base64Image);
        formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

        const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) throw new Error('Falha no upload da imagem');

        const data = await response.json();
        const urlFoto = data.secure_url;

        // 2. Salva os dados no Supabase
        const { error } = await supabase
            .from('posts')
            .insert([
                {
                    autor: usuarioLogado,
                    imagem: urlFoto,
                    mensagem: mensagem
                }
            ]);

        if (error) throw error;

        alert("Sua mensagem foi postada com sucesso.\nFaça login novamente para visualizar o Mural.");

        formLogin.reset();
        inputFoto.value = "";
        previewFoto.style.display = 'none';
        previewFoto.src = "";
        base64Image = "";
        document.getElementById('input-mensagem').value = "";

        showScreen('tela-login');

    } catch (error) {
        console.error("Erro ao postar: ", error);
        alert("Ocorreu um erro ao enviar sua postagem. Verifique sua internet.");
    } finally {
        btn.innerText = "Confirmar";
        btn.disabled = false;
    }
});

// ==========================================
// 7. RENDERIZAR O MURAL (BUSCAR DO SUPABASE)
// ==========================================
async function renderizarMural() {
    const grid = document.getElementById('grid-mural');
    grid.innerHTML = "<p style='grid-column: span 2; text-align: center;'>Carregando mural...</p>";

    postsCache = [];

    try {
        // Busca todos os posts, ordenando do mais antigo para o mais novo
        const { data, error } = await supabase
            .from('posts')
            .select('*')
            .order('data', { ascending: true });

        if (error) throw error;

        if (data.length === 0) {
            grid.innerHTML = "<p style='grid-column: span 2; text-align: center;'>Nenhuma postagem ainda.</p>";
            return;
        }

        grid.innerHTML = "";
        postsCache = data; // Salva na memória para a função de deletar

        postsCache.forEach((post, index) => {
            const numeroPost = String(index + 1).padStart(3, '0');
            const card = document.createElement('div');
            card.className = 'post-card';

            card.innerHTML = `
                <div style="position:relative; width:100%; height:200px; overflow:hidden;">
                    <img src="${post.imagem}" class="foto-post" crossorigin="anonymous">
                    <img src="assets/logo.png" class="logo-mural">
                    <div class="box-mensagem-mural">
                        ${post.mensagem}
                    </div>
                </div>
                <div class="post-legenda">Post ${numeroPost} - ${post.autor}</div>
            `;
            grid.appendChild(card);
        });

    } catch (error) {
        console.error("Erro ao carregar mural: ", error);
        grid.innerHTML = "<p style='grid-column: span 2; text-align: center;'>Erro ao carregar o mural. Tente novamente.</p>";
    }
}

// ==========================================
// 8. LÓGICA DO ADMINISTRADOR (DELETAR)
// ==========================================
document.getElementById('btn-deletar').addEventListener('click', async () => {
    const idParaDeletar = document.getElementById('input-deletar-id').value;
    const index = parseInt(idParaDeletar) - 1;

    if (postsCache.length === 0) {
        alert("Por favor, entre no Mural primeiro para carregar a lista de posts.");
        return;
    }

    if (index >= 0 && index < postsCache.length) {
        const postParaDeletar = postsCache[index];

        if (confirm(`Tem certeza que deseja deletar o Post ${idParaDeletar} de ${postParaDeletar.autor}?`)) {
            try {
                // Deleta o post do Supabase pelo ID
                const { error } = await supabase
                    .from('posts')
                    .delete()
                    .eq('id', postParaDeletar.id);

                if (error) throw error;

                alert("Post deletado do mural com sucesso!");
                document.getElementById('input-deletar-id').value = "";

                // Recarrega o mural para atualizar a lista
                await renderizarMural();

            } catch (error) {
                console.error("Erro ao deletar: ", error);
                alert("Erro ao deletar o post.");
            }
        }
    } else {
        alert("Número de post inválido. Verifique o mural.");
    }
});

document.getElementById('btn-encerrar').addEventListener('click', () => {
    isAdmin = false;
    formLogin.reset();
    showScreen('tela-login');
});