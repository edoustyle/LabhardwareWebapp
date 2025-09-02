import { useState, useEffect } from 'react';
import { IonSplitPane, IonHeader, IonButtons, IonMenuButton, 
  IonToolbar, IonButton,IonTitle, IonContent, IonList, IonItem, 
  IonLabel, IonGrid, IonSpinner, IonRow, IonIcon } from '@ionic/react';
import { alertCircleOutline } from 'ionicons/icons';
import axios from 'axios';
import './Notificacoes.css'
import Menu from '../components/Menu';
import MenuAdm from '../components/MenuAdm';
import BlockedStatus from '../components/BlockedStatus';
import CartButton from '../components/CardButton';
import LogoutButton from '../components/LogoutButton';
import SaldoIcon from '../components/SaldoIcon';
import TaxaStatus from '../components/TaxaStatus';
import NotificationIcon from '../components/NotificationIcon';

interface Notificacoes {
  id_notificacao: number;
  id_usuario: number;
  mensagem: string;
  tipo_notificacao: string;
  dados: DadosNotificacao;
  acao_tomada: string;
  id_relacionado: number;
  lida: boolean;
  data_envio: number;
}

interface DadosNotificacao {
  quantidade: string;
  dataFormatada: string;
  id_ferramenta: number;
}

const NotificacoesPage: React.FC = () => {
  const [notificacoes, setNotificacoes] = useState<Notificacoes[]>([]);
  const [usuarioTipo, setUsuarioTipo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  
  const fetchNotifications = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      setLoading(true);
      setError(null);
      // Busca o ID do usuário
      const response2 = await axios.get("/api/user", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const usuarioId = response2.data.id;
      const tipoUsuario = response2.data.tipo_usuario;
      setUsuarioTipo(tipoUsuario);
      const response = await axios.get(`/api/notificacoes/${usuarioId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      //console.log(tipoUsuario);
      setNotificacoes(response.data);
    } catch (error) {
      console.error('Erro ao buscar notificações:', error);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchNotifications();
  }, []);

  const marcarComoLida = async (id_notificacao: number) => {
    try {
      await axios.put(`/api/notificacoes/${id_notificacao}/marcar-lida`);

      // Atualizar estado local
      setNotificacoes((prevNotificacoes) =>
        prevNotificacoes.map((notificacao) =>
          notificacao.id_notificacao === id_notificacao
            ? { ...notificacao, lida: true }
            : notificacao
        )
      );
    } catch (error) {
      console.error('Erro ao marcar notificação como lida:', error);
    }
  };

  return (
    <IonSplitPane contentId="main">
      {usuarioTipo === 'aluno' ? <Menu /> : <MenuAdm />}
      <IonContent className='notificacoes-content'>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            {/* Cabeçalho completo para alunos */}
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
                <IonTitle>Notificações</IonTitle>
                <IonButtons slot="end" className="scrollable-buttons">
                {usuarioTipo === 'aluno' ? (
                  <>
                    <BlockedStatus/>
                    <TaxaStatus/>
                    <NotificationIcon/>
                    <SaldoIcon/>
                    <CartButton/>
                    <LogoutButton />
                  </>
                ) : (
                  <>
                    <NotificationIcon/>
                    <LogoutButton />
                  </>
                )}
                </IonButtons>
              </div>
            </div>
          </IonToolbar>
        </IonHeader>
        <IonRow style={{alignItems: 'center', justifyContent: 'center'}}>
          {(loading || !notificacoes) && (
            <div className="loading-overlay">
              <div className="loading-content">
                <IonSpinner name="crescent" />
                <p>Carregando notificações...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="error-overlay">
              <div className="error-content">
                <p>{error}</p>
                <IonButton 
                  onClick={fetchNotifications}
                  fill="solid" 
                  color="primary"
                  className="retry-button"
                >
                  Tentar novamente
                </IonButton>
              </div>
            </div>
          )}
          {/* Exibe mensagem quando não há ferramentas encontradas */}
          {!loading && !error && notificacoes && notificacoes.length === 0 && (
            <div className="empty-state">
              <IonIcon icon={alertCircleOutline} size="large" />
              <p>Nenhuma notificacao encontrada.</p>
              {searchTerm && (
                <IonButton 
                  onClick={() => setSearchTerm('')}
                  fill="clear"
                >
                  Limpar pesquisa
                </IonButton>
              )}
            </div>
          )}
        </IonRow>
        <IonGrid>
        <IonList>
          {notificacoes.map((notificacao) => (
            <IonItem
              key={notificacao.id_notificacao}
              routerLink={
                notificacao.tipo_notificacao === "devolucao"
                  ? "/avaliardev"
                  : `/detalhes-notificacao/${notificacao.id_notificacao}`
              }
              routerDirection="forward"
              onClick={() => marcarComoLida(notificacao.id_notificacao)}
              className={notificacao.lida ? "notificacao-lida" : "notificacao-nao-lida"}
            >
              <IonLabel>
                <h2>{notificacao.mensagem}</h2>
                <p>{new Date(notificacao.data_envio).toLocaleString()}</p>
              </IonLabel>
            </IonItem>
          ))}
        </IonList>
        </IonGrid>
      </IonContent>
    </IonSplitPane>
  );
};

export default NotificacoesPage;