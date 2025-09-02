import { useState, useEffect } from 'react';
import { IonSplitPane, IonHeader, IonButtons, IonRow,
  IonMenuButton, IonToolbar, IonSpinner, IonTitle, IonIcon,
  IonContent, IonList, IonItem, IonLabel, IonGrid, IonButton } from '@ionic/react';
import { alertCircleOutline } from 'ionicons/icons';
import axios from 'axios';
import './Notificacoes.css';
import MenuAdm from '../components/MenuAdm';
import LogoutButton from '../components/LogoutButton';
import NotificationIcon from '../components/NotificationIcon';

interface HistoricoInventario {
  id: number;
  mensagem: string;
  tipo: string;
  dados: DadosHistorico;
  id_relacionado: number;
  data_envio: number;
}
  
interface DadosHistorico {
  quantidade?: string;
  dataFormatada?: string;
  id_ferramenta?: number;
  id_usuario?: number;
  saldo_adicionado?: number;
}

const HistoricoInventarioPage: React.FC = () => {
  const [historico, setHistorico] = useState<HistoricoInventario[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');

  const fetchHistorico = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`/api/historico-inventario`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setHistorico(response.data);
    } catch (error) {
      console.error('Erro ao buscar histórico de inventário:', error);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchHistorico();
  }, []);

  return (
    <IonSplitPane contentId="main">
      <MenuAdm />
      <IonContent className='notificacoes-content'>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            <IonTitle className="title">Histórico do Inventário</IonTitle>
            <IonButtons slot="end">
              <NotificationIcon/>
              <LogoutButton />
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        
        <IonGrid>
          <IonRow style={{alignItems: 'center', justifyContent: 'center'}}>
            {(loading || !historico) && (
              <div className="loading-overlay">
                <div className="loading-content">
                  <IonSpinner name="crescent" />
                  <p>Carregando histórico...</p>
                </div>
              </div>
            )}
            {error && (
              <div className="error-overlay">
                <div className="error-content">
                  <p>{error}</p>
                  <IonButton 
                    onClick={fetchHistorico}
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
            {!loading && !error && historico && historico.length === 0 && (
              <div className="empty-state">
                <IonIcon icon={alertCircleOutline} size="large" />
                <p>Nenhum histórico encontrado.</p>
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
          <IonList>
            {historico.map((item) => (
              <IonItem
                key={item.id}
                routerLink={`/detalhes-historico/${item.id}`}
                routerDirection="forward"
              >
                <IonLabel>
                  <h2>{item.mensagem}</h2>
                  <p>{new Date(item.data_envio).toLocaleString()}</p>
                </IonLabel>
              </IonItem>
            ))}
          </IonList>
        </IonGrid>
      </IonContent>
    </IonSplitPane>
  );
};

export default HistoricoInventarioPage;