// Variáveis Globais
let usuarioLogado = "";
let isAdmin = false;
// Busca os posts salvos no navegador.
let posts = JSON.parse(localStorage.getItem('posts17AnosDia11')) || [];

// Mapeamento de todas as telas
const screens = document.querySelectorAll('.screen');

// Função para trocar de tela
function showScreen(screenId) {
    screens.forEach(screen => screen.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

// ==========================================
// 1. LÓGICA DE LOGIN
// ==========================================
const formLogin = document.getElementById('form-login');
const inputNome = document.getElementById('input-nome');
const inputSenha = document.getElementById('input-senha');

formLogin.addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = inputNome.value.trim();
    const senha = inputSenha.value.trim();

    if (senha === "dia11") {
        usuarioLogado = nome;
        isAdmin = false;
        showScreen('tela-menu');
    } else if (senha === "Crocco") {
        usuarioLogado = nome;
        isAdmin = true;
        showScreen('tela-admin');
    } else {
        alert("Senha incorreta! Tente novamente.");
    }
});

// ==========================================
// 2. NAVEGAÇÃO DO MENU
// ==========================================
document.getElementById('btn-nova-postagem').addEventListener('click', () => {
    const jaPostou = posts.some(post => post.autor.toLowerCase() === usuarioLogado.toLowerCase());

    if (jaPostou) {
        alert("Você já realizou uma postagem! Só é permitida uma por usuário.");
    } else {
        showScreen('tela-regras');
    }
});

document.getElementById('btn-ver-mural').addEventListener('click', () => {
    renderizarMural();
    showScreen('tela-mural');
});

document.getElementById('btn-entendi').addEventListener('click', () => {
    showScreen('tela-criar');
});

// BOTÃO DO MURAL: Agora vai DIRETO para o Login e limpa os campos
document.getElementById('btn-voltar-mural').addEventListener('click', () => {
    formLogin.reset();
    showScreen('tela-login');
});

// ==========================================
// 3. LÓGICA DE CRIAR POSTAGEM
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
            base64Image = event.target.result;
            previewFoto.src = base64Image;
            previewFoto.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
});

// ==========================================
// 4. CONFIRMAR A POSTAGEM
// ==========================================
document.getElementById('btn-confirmar-postagem').addEventListener('click', () => {
    const mensagem = document.getElementById('input-mensagem').value.trim();

    if (!base64Image) {
        alert("Por favor, selecione uma foto.");
        return;
    }
    if (!mensagem) {
        alert("Por favor, escreva uma mensagem.");
        return;
    }

    const novoPost = {
        id: Date.now(),
        autor: usuarioLogado,
        imagem: base64Image,
        mensagem: mensagem
    };

    posts.push(novoPost);
    localStorage.setItem('posts17AnosDia11', JSON.stringify(posts));

    alert("Sua mensagem foi postada com sucesso.\nFaça login novamente para visualizar o Mural dos 17 anos do Dia 11.");

    formLogin.reset();
    inputFoto.value = "";
    previewFoto.style.display = 'none';
    previewFoto.src = "";
    base64Image = "";
    document.getElementById('input-mensagem').value = "";

    showScreen('tela-login');
});

// ==========================================
// 5. RENDERIZAR O MURAL DE POSTAGENS
// ==========================================
function renderizarMural() {
    const grid = document.getElementById('grid-mural');
    grid.innerHTML = "";

    if (posts.length === 0) {
        grid.innerHTML = "<p style='grid-column: span 2; text-align: center;'>Nenhuma postagem ainda.</p>";
        return;
    }

    posts.forEach((post, index) => {
        const numeroPost = String(index + 1).padStart(3, '0');
        const card = document.createElement('div');
        card.className = 'post-card';

        // Estrutura do card com as classes corretas
        card.innerHTML = `
            <div style="position:relative; width:100%; height:200px; overflow:hidden;">
                <img src="${post.imagem}" class="foto-post">
                <img src="assets/logo.png" class="logo-mural">
                <div class="box-mensagem-mural">
                    ${post.mensagem}
                </div>
            </div>
            <div class="post-legenda">Post ${numeroPost} - ${post.autor}</div>
        `;
        grid.appendChild(card);
    });
}

// ==========================================
// 6. LÓGICA DO ADMINISTRADOR
// ==========================================
document.getElementById('btn-deletar').addEventListener('click', () => {
    const idParaDeletar = document.getElementById('input-deletar-id').value;
    const index = parseInt(idParaDeletar) - 1;

    if (index >= 0 && index < posts.length) {
        if (confirm(`Tem certeza que deseja deletar o Post ${idParaDeletar} de ${posts[index].autor}?`)) {
            posts.splice(index, 1);
            localStorage.setItem('posts17AnosDia11', JSON.stringify(posts));
            alert("Post deletado com sucesso!");
            document.getElementById('input-deletar-id').value = "";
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