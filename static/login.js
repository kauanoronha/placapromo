document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value.trim();
    const errorMsg = document.getElementById('errorMsg');
    const submitBtn = document.getElementById('submitBtn');

    errorMsg.style.display = 'none';
    submitBtn.innerText = 'Autenticando...';
    submitBtn.disabled = true;

    try {
        // =========================================================
        // TODO: SUBSTITUA A URL ABAIXO PELA URL REAL DO POSTMAN
        // =========================================================
        const API_URL = "https://sulparcim.dataciss.com.br:4665/cisspoder-auth/oauth/token";

        // Bloqueio de segurança temporário para teste se a API não for preenchida
        // if (API_URL === "URL_DA_SUA_API_AQUI") {
        // Conta de teste local caso queira ver a tela funcionando antes de linkar a API:
        //if(email === "admin" && password === "admin") {
        //localStorage.setItem("token", "token-de-teste-local");
        // window.location.href = "/";
        //   return;
        // } else {
        //       throw new Error("⚠️ A API do Postman ainda não foi preenchida no arquivo login.js. (Use admin/admin para testar o layout por enquanto).");
        //  }
        // }

        // Preparar os dados no formato x-www-form-urlencoded exigido pela API
        const params = new URLSearchParams();
        params.append('username', email); // A API espera 'username'
        params.append('password', password);
        params.append('grant_type', 'password');
        params.append('client_secret', 'poder7547');
        params.append('client_id', 'cisspoder-oauth');

        // Chamada real para a API do seu servidor
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params
        });

        const data = await response.json();

        // Se a chamada foi sucesso e retornou o token:
        const finalToken = data.access_token || data.token;
        if (response.ok && finalToken) {
            localStorage.setItem("token", finalToken);
            window.location.href = "/"; // Redireciona para o painel
        } else {
            throw new Error(data.message || data.error || "Credenciais inválidas ou erro no acesso.");
        }
    } catch (err) {
        errorMsg.innerText = err.message;
        errorMsg.style.display = 'block';
    } finally {
        submitBtn.innerText = 'Entrar no Sistema';
        submitBtn.disabled = false;
    }
});
