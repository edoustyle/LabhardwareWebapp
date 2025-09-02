if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((registration) => {
            console.log('Desativando e removendo Service Worker:', registration);
            registration.unregister(); // Desregistra o Service Worker
        });
    }).catch((error) => {
        console.error('Erro ao desregistrar Service Workers:', error);
    });
}
