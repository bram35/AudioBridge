const messageInput = document.getElementById('message');
const sendButton = document.getElementById('send');
const statusElement = document.getElementById('status');
const addressesElement = document.getElementById('addresses');
const resultElement = document.getElementById('result');

function updateStatus(data) {
    statusElement.textContent =
        data.clients > 0
            ? `${data.clients} mobiele app(s) verbonden`
            : 'Geen mobiele apps verbonden';
}

async function loadInfo() {
    const info = await window.bridge.getInfo();

    addressesElement.innerHTML = '';

    info.addresses.forEach(address => {
        const element = document.createElement('p');
        element.textContent = `IP: ${address}:${info.port}`;
        addressesElement.appendChild(element);
    });

    updateStatus(info);
}

window.bridge.onStatus(updateStatus);

sendButton.addEventListener('click', async () => {
    const message = messageInput.value.trim();

    if (!message) return;

    const sent = await window.bridge.sendText(message);

    if (sent) {
        resultElement.textContent = 'Bericht verstuurd!';
        messageInput.value = '';
    } else {
        resultElement.textContent = 'Geen mobiele app verbonden.';
    }
});

loadInfo();