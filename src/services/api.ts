import axios from 'axios';

// Cria uma instância do Axios
const api = axios.create({
  baseURL: 'https://localhost:8100/api',
  timeout: 5000,
});

// Intercepta as respostas para capturar erro 403 (token expirado)
api.interceptors.response.use(
  (response) => response, // Retorna a resposta se estiver tudo certo
  (error) => {
    if (error.response && error.response.status === 403) {
      alert('Sua sessão expirou. Faça login novamente.');
      // Remove o token salvo no localStorage
      localStorage.removeItem('token');

      // Redireciona para a tela de login
      window.location.href = '/login'; // Ajuste conforme seu roteamento
    }

    return Promise.reject(error); // Retorna o erro normalmente
  }
);

export default api;