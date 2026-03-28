function buscarProduto() {
    const empresa = document.getElementById("empresa_id").value.trim() || "1";
    const promocao = document.getElementById("promocao_id").value.trim() || "1";
    const errorMsg = document.getElementById("error-message");
    errorMsg.innerText = "";

    fetch(`/api/products?empresa_id=${empresa}&promocao_id=${promocao}`)
        .then(response => {
            if (!response.ok) {
                throw new Error("Erro ao buscar produtos no servidor.");
            }
            return response.json();
        })
        .then(dataArray => {
            const wrapper = document.getElementById("plaques-wrapper");
            wrapper.innerHTML = ""; // Limpa os anteriores

            if (dataArray.length === 0) {
                errorMsg.innerText = "Nenhum produto encontrado para os códigos informados.";
                return;
            }

            dataArray.forEach(data => {
                let dataFormatada = data.validade;
                if (data.validade) {
                    const dataOnly = data.validade.split(' ')[0];
                    if (dataOnly.includes('-')) {
                        const parts = dataOnly.split('-');
                        if (parts.length === 3) {
                            dataFormatada = `${parts[2]}/${parts[1]}/${parts[0]}`;
                        }
                    }
                }

                const precoAntigoNum = data.preco_antigo.replace('R$ ', '');
                const precoNovoNum = data.preco_novo;
                const codBarras = data.codigo_barras || "N/A";

                // Calculate dynamic text sizing based on price length
                const len = precoNovoNum.length;
                let priceStyle = "";
                let currencyStyle = "";
                if (len <= 5) { // e.g. "44,90"
                    priceStyle = "font-size: 165px; letter-spacing: -5px;";
                } else if (len === 6) { // e.g. "569,00"
                    priceStyle = "font-size: 140px; letter-spacing: -4px;";
                    currencyStyle = "font-size: 55px; margin-top: 25px;";
                } else if (len === 7) { // e.g. "1.199,0"
                    priceStyle = "font-size: 120px; letter-spacing: -3px;";
                    currencyStyle = "font-size: 50px; margin-top: 20px;";
                } else if (len >= 8) { // e.g. "10.000,00"
                    priceStyle = "font-size: 100px; letter-spacing: -2px;";
                    currencyStyle = "font-size: 40px; margin-top: 15px;";
                }

                // Header and Footer Logic based on Type
                const tipoPlaca = document.getElementById("tipo_placa").value;
                let headerContent = '';
                let footerContent = '';
                
                if (tipoPlaca === 'whatsapp') {
                    headerContent = `
                        <div class="banner-text"><span>OFERTA <strong class="highlight">EXCLUSIVA</strong> DO WHATSAPP!</span></div>
                        <div class="banner-icon"><i class="fa-brands fa-whatsapp"></i></div>
                    `;
                    footerContent = `
                        <div class="qr-box" id="qrcode-${data.codigo}"></div>
                        <div class="footer-right">
                            <div class="group-info">
                                <p>Acesse o nosso grupo pelo QR-code ou pelo site:</p>
                                <h2 class="site-link">OFERTAS.LOJAOTOTAL.COM.BR</h2>
                            </div>
                            <div class="group-highlight">
                                <div class="highlight-text">
                                    <span>OFERTA <span class="strong">EXCLUSIVA</span> PARA</span>
                                    <br>
                                    <span>QUEM ESTÁ NO NOSSO GRUPO!</span>
                                </div>
                            </div>
                        </div>
                    `;
                } else if (tipoPlaca === 'promocao_mes') {
                    headerContent = `
                        <div class="banner-flat">
                            <div class="banner-flat-text">
                                <span class="top">PROMOÇÃO</span>
                                <span class="bottom">DO MÊS</span>
                            </div>
                            <img src="/static/logo.png" alt="Lojão Total" class="banner-logo">
                        </div>
                    `;
                    footerContent = `
                        <div class="installment-box outline-style">
                            <h2>PARCELAMOS EM TODOS OS CARTÕES EM ATÉ <strong>3X SEM JUROS</strong></h2>
                        </div>
                    `;
                } else if (tipoPlaca === 'super_oferta') {
                    headerContent = `
                        <div class="super-tag-container">
                            <div class="super-tag">SUPER OFERTA</div>
                        </div>
                    `;
                    footerContent = `
                        <div class="installment-box solid-style">
                            <h2>PARCELAMOS EM TODOS OS CARTÕES EM ATÉ 3X SEM JUROS.</h2>
                        </div>
                    `;
                }

                // Criando o elemento html para a placa
                const plaqueDiv = document.createElement("div");
                plaqueDiv.className = "plaque-container theme-" + tipoPlaca;
                plaqueDiv.innerHTML = `
                    <div class="banner-top">
                        ${headerContent}
                    </div>

                    <div class="product-name-container">
                        <h1>${data.nome}</h1>
                    </div>

                    <div class="price-box">
                        <div class="price-de">
                            <span>DE: <span class="strike">R$ ${precoAntigoNum}</span></span>
                        </div>
                        <div class="price-por-wrapper">
                            <span class="por-label">POR:</span>
                        </div>
                        <div class="price-main">
                            <div class="currency-symbol" style="${currencyStyle}">R$</div>
                            <div class="price-value" style="${priceStyle}">${precoNovoNum}</div>
                        </div>
                        
                        <div class="codes-footer">
                            <div class="code-int">Cód. Int: <strong>${data.codigo}</strong></div>
                            <div class="code-bar">Cód. Barras: <strong>${codBarras}</strong></div>
                        </div>
                    </div>

                    <div class="validity">
                        <u>Promoção válida até: <span>${dataFormatada}</span>, ou enquanto durar o estoque.</u>
                    </div>

                    <div class="footer-container ${tipoPlaca !== 'whatsapp' ? 'no-qr' : ''}">
                        ${footerContent}
                    </div>
                 `;

                wrapper.appendChild(plaqueDiv);

                // Gerar o QR Code SOMENTE se for WhatsApp
                if (tipoPlaca === 'whatsapp') {
                    const urlDestino = `https://ofertas.lojaototal.com.br`;
                    new QRCode(document.getElementById(`qrcode-${data.codigo}`), {
                        text: urlDestino,
                        width: 220, // Slightly reduced
                        height: 220,
                        colorDark: "#000000",
                        colorLight: "#ffffff",
                        correctLevel: QRCode.CorrectLevel.H
                    });
                }
            });
        })
        .catch(err => {
            errorMsg.innerText = err.message;
        });
}

function logout() {
    localStorage.removeItem("token");
    window.location.href = "/static/login.html";
}
