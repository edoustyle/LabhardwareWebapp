import { IonApp, IonRouterOutlet, IonSplitPane, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Redirect, Route } from 'react-router-dom';
import Login from './pages/Login';
import Cadastro from './pages/Cadastro';
import HomePage from './pages/HomePage';
import { jwtDecode } from 'jwt-decode';
import Ferramentas from './pages/Ferramentas';
import Historico from './pages/Historico';
import Perfil from './pages/Perfil';
import AdminPage from './pages/AdminPage';
import AddFerramenta from './pages/AddFerramenta';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import EditarRemover from './pages/EditarRemover';
import EditarFerramenta from './pages/EditarFerramenta';
import DetalhesFerramenta from './pages/DetalhesFerramenta';
import Carrinho from './pages/Carrinho';
import Emprestar from './pages/Emprestar';
import Notificacoes from './pages/Notificacoes';
import DetalhesNotificacao from './pages/DetalhesNotificacao';
import PendenteAtrasados from './pages/PendentesAtrasados';
import AvaliarDevolucao from './pages/AvaliarDevolucao';
import AvDevId from './pages/AvDevId';
import GerenciaUser from './pages/GerenciaUser';
import DetalhesUser from './pages/DetalhesUser';
import HistoricoInventarioPage from './pages/HistoricoInventario';
import DetalhesHistorico from './pages/DetalhesHistorico';
import Estatisticas from './pages/Estatisticas';
import { BrowserRouter as Router } from 'react-router-dom';
import EmailVerificationPage from './pages/EmailVerification';
import DetalhesComponentes from './pages/DetalhesComponentes';
import Historico_Adm from './pages/Historico_Adm';
import ComoFunciona from './pages/ComoFunciona';
import FieldValidation from './components/FieldValidation';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';
import '@ionic/react/css/palettes/dark.system.css';
import './theme/variables.css';
import React, { useEffect } from 'react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ProtectedRoute from './components/ProtectedRoute';

setupIonicReact();

const isAuthenticated = (): boolean => {
  const token = localStorage.getItem('token');

  if (!token) return false;

  try {
    const decodedToken: any = jwtDecode(token);
    const currentTime = Date.now() / 1000;

    return decodedToken.exp > currentTime;
  } catch (error) {
    console.error('Erro ao decodificar o token', error);
    return false;
  }
};

const getUserType = (): string | null => {
  const token = localStorage.getItem('token');

  if (!token) return null;

  try {
    const decodedToken: any = jwtDecode(token);
    //console.log('Token decodificado:', decodedToken); // Diagnóstico
    return decodedToken.tipo_usuario;
  } catch (error) {
    //console.error('Erro ao decodificar o token', error);
    return null;
  }
};

// Função para solicitar permissão e inscrever o usuário
const solicitarPermissaoNotificacoes = async () => {
  try {
    const permissao = await Notification.requestPermission();
    if (permissao === 'granted') {
      //console.log('Permissão para notificações concedida.');

      // Gerar chave pública/privada (VAPID)
      const applicationServerKey = urlBase64ToUint8Array(
        'BG_Re-OPXi6Xh0thQ1aYAdct1AW2DlTDX5GlRLpTxmnBkp0c6CPtqvdRLFxOdjGLjn6Pd5eG17JSR3OIoNeN5kg') as BufferSource;

      // Inscrever o usuário para notificações push
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey,
      });

      //console.log('Inscrito para notificações push:', subscription);

      // Enviar a inscrição para o backend
      await fetch('/api/salvar-inscricao', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ subscription }),
      })
        .then((response) => { response.json(); })
        .then((data) => { console.log(data); })
        .catch((error) => { console.error('Erro ao salvar inscrição:', error); });

      //console.log('Inscrição enviada para o backend.');
    } else {
      //console.log('Permissão para notificações negada.');
    }
  } catch (error) {
    console.error('Erro :', error);
  }
};

// Função para converter chave VAPID
const urlBase64ToUint8Array = (base64String: string): Uint8Array => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
};

const App: React.FC = () => {
  const userType = getUserType();

  useEffect(() => {
    // Evita que o React processe service-worker.js como uma rota
    if (window.location.pathname === '/service-worker.js') return;
    // Registrar o Service Worker
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
      navigator.serviceWorker.register('/service-worker.js')
        .then((registration) => {
          //console.log('Service Worker registrado com sucesso:', registration);

          // Solicitar permissão e inscrever o usuário após o registro do Service Worker
          if (isAuthenticated()) {
            solicitarPermissaoNotificacoes();
          }
        })
        .catch((error) => {
          console.error('Erro ao registrar Service Worker:', error);
        });
    } else {
      console.warn('Service Workers não são suportados ou o ambiente não é seguro (HTTPS/localhost).');
    }
  }, []);
  useEffect(() => {
    // Força o tema escuro no body
    document.body.classList.add('dark');
    document.body.style.setProperty('--ion-background-color', 'rgb(36, 36, 36)');
    document.body.style.setProperty('--ion-text-color', '#e0e0e0');
  }, []);

  return (
    <IonApp>
      <IonReactRouter>
        <IonSplitPane contentId="main">
          <ToastContainer
            position="top-right"
            autoClose={5000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
          />
          <IonRouterOutlet id="main">
            <Route path="/" exact>
              {/* Redireciona com base no tipo de usuário */}
              {isAuthenticated() ? (
                userType === 'admin' ? <Redirect to="/adminpage" /> : <Redirect to="/homepage" />
              ) : (
                <Redirect to="/login" />
              )}
            </Route>

            {/* Rotas para alunos */}
            <ProtectedRoute path="/homepage" exact component={HomePage} allowedUserTypes={['aluno']} />
            <ProtectedRoute path="/ferramentas" exact component={Ferramentas} allowedUserTypes={['aluno']} />
            <ProtectedRoute path="/perfil" exact component={Perfil} allowedUserTypes={['aluno']} />
            <ProtectedRoute path="/detalhes/:id" exact component={DetalhesFerramenta} allowedUserTypes={['aluno']} />
            <ProtectedRoute path="/carrinho" exact component={Carrinho} allowedUserTypes={['aluno']} />
            <ProtectedRoute path="/emprestar/:id" exact component={Emprestar} allowedUserTypes={['aluno']} />
            <ProtectedRoute path="/detalhes-componentes/:id" exact component={DetalhesComponentes} allowedUserTypes={['admin']} />
            <ProtectedRoute path="/como-funciona" exact component={ComoFunciona} allowedUserTypes={['aluno']} />

            {/* Rotas para administradores */}
            <ProtectedRoute path="/adminpage" exact component={AdminPage} allowedUserTypes={['admin']} />
            <ProtectedRoute path="/addferramenta" exact component={AddFerramenta} allowedUserTypes={['admin']} />
            <ProtectedRoute path="/ferramentas-cadastradas" exact component={EditarRemover} allowedUserTypes={['admin']} />
            <ProtectedRoute path="/editar/:id" exact component={EditarFerramenta} allowedUserTypes={['admin']} />
            <ProtectedRoute path="/pendentes-atrasados" exact component={PendenteAtrasados} allowedUserTypes={['admin']} />
            <ProtectedRoute path="/avaliardev" exact component={AvaliarDevolucao} allowedUserTypes={['admin']} />
            <ProtectedRoute path="/avaliardev/:id" exact component={AvDevId} allowedUserTypes={['admin']} />
            <ProtectedRoute path="/usuarios" exact component={GerenciaUser} allowedUserTypes={['admin']} />
            <ProtectedRoute path="/detalhes-usuario/:id" exact component={DetalhesUser} allowedUserTypes={['admin']} />
            <ProtectedRoute path="/historico-inventario" exact component={HistoricoInventarioPage} allowedUserTypes={['admin']} />
            <ProtectedRoute path="/detalhes-historico/:id" exact component={DetalhesHistorico} allowedUserTypes={['admin']} />
            <ProtectedRoute path="/estatisticas" exact component={Estatisticas} allowedUserTypes={['admin']} />
            <ProtectedRoute path="/historico-adm" exact component={Historico_Adm} allowedUserTypes={['admin']} />

            {/* Rotas públicas (acessíveis sem autenticação) */}
            <Route path="/login" exact component={Login} />
            <Route path="/cadastro" component={Cadastro} />
            <Route path="/forgot-password" exact component={ForgotPassword} />
            <Route path="/reset-password" exact component={ResetPassword} />
            <Route path="/notificacoes" exact component={Notificacoes} />
            <Route path="/detalhes-notificacao/:id" exact component={DetalhesNotificacao} />
            <Route path="/verificar-email/:token" component={EmailVerificationPage} />
            <Route path="/field-validation" component={FieldValidation} />

            {/* Rota para página não encontrada - redireciona para a página apropriada */}
            <Route render={() =>
              isAuthenticated() ? (
                getUserType() === 'admin' ? <Redirect to="/adminpage" /> : <Redirect to="/homepage" />
              ) : (
                <Redirect to="/login" />
              )
            } />
          </IonRouterOutlet>
        </IonSplitPane>
      </IonReactRouter>
    </IonApp>
  );
};

export default App;