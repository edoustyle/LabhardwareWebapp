// Versão atualizada do Service Worker
console.log('Service Worker atualizado em:', new Date().toISOString());

self.addEventListener('push', (event) => {
    let payload;
    try {
        // Extrair o payload da notificação
        payload = event.data ? JSON.parse(event.data.text()) : { title: 'Notificação', body: 'Sem conteúdo' };
        console.log('Payload recebido:', payload); // Log do payload recebido
    } catch (error) {
        console.error('Erro ao processar o payload:', error);
        payload = { title: 'Notificação', body: 'Sem conteúdo' };
    }

    // Garantir que o título e o corpo sejam extraídos corretamente
    const title = payload.title || 'Notificação';
    const body = payload.body || 'Sem conteúdo';

    console.log('Título da notificação:', title); // Log do título
    console.log('Corpo da notificação:', body);   // Log do corpo

    const options = {
        body: body, // Corpo da notificação
        icon: '/icons/icon-192x192.png', // Ícone da notificação
        badge: '/icons/badge.png', // Ícone do badge
    };

    // Exibir a notificação
    event.waitUntil(
        self.registration.showNotification(title, options)
    );
});