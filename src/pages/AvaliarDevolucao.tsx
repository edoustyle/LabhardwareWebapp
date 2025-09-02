import {
  IonButtons, IonSearchbar, IonContent, IonHeader, IonIcon,
  IonMenuButton, IonTitle, IonToolbar, IonSplitPane, IonItem, IonRow,
  IonAvatar, IonLabel, IonCard, IonSpinner, IonButton
} from '@ionic/react';
import { useParams } from 'react-router';
import { alertCircleOutline } from 'ionicons/icons';
import './Historico.css';
import { useState, useEffect } from 'react';
import axios from 'axios';
import MenuAdm from '../components/MenuAdm';
import LogoutButton from '../components/LogoutButton';
import NotificationIcon from '../components/NotificationIcon';

interface Loan {
  id_usuario: number;
  id_ferramenta: number;
  data_emprestimo: number;
  data_devolucao: string;
  status: string;
  visto: string;
  observ: string;
  nome_usuario: string;
  nome_ferramenta: string;
  foto_ferramenta: string;
  quantidade: number;
  id_emprestimo: number;
}

// Defina um tipo de guarda para verificar se é um empréstimo
function isEmprestimo2(item: any): item is Loan {
  return item.status !== undefined;
}

const AvaliarDevolucao: React.FC = () => {
  const { name } = useParams<{ name: string; }>();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [searchText, setSearchText] = useState('');
  const [filter, setFilter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState<string>('');

  const handleSearch = (event: CustomEvent) => {
    setSearchText(event.detail.value);
  };

  const handleFilter = (event: CustomEvent) => {
    setFilter(event.detail.value);
  };

  async function fetchLoans() {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/loans-adm', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setLoans(response.data);
    } catch (error) {
      console.error('Error fetching loans', error);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    fetchLoans();
  }, []);

  return (
    <IonSplitPane contentId="main">
      <MenuAdm />
      <IonContent className="home-page-content">
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            {/* Container scrollável para os botões */}
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
                <IonTitle className="welcome-title">Avaliar Devolução</IonTitle>
                <IonButtons slot="end" className="scrollable-buttons">
                  <NotificationIcon />
                  <LogoutButton />
                </IonButtons>
              </div>
            </div>
          </IonToolbar>
        </IonHeader>
        <IonCard className="responsive-card">
          <IonToolbar>
            <IonSearchbar
              value={searchText}
              onIonChange={handleSearch}
              placeholder="Pesquisar"
            />
          </IonToolbar>
          <IonRow style={{ alignItems: 'center', justifyContent: 'center' }}>
            {(loading) && (
              <div className="loading-overlay">
                <div className="loading-content">
                  <IonSpinner name="crescent" />
                  <p>Carregando itens...</p>
                </div>
              </div>
            )}

            {error && (
              <div className="error-overlay">
                <div className="error-content">
                  <p>{error}</p>
                  <IonButton
                    onClick={fetchLoans}
                    fill="solid"
                    color="primary"
                    className="retry-button"
                  >
                    Tentar novamente
                  </IonButton>
                </div>
              </div>
            )}
            {/* Exibe mensagem quando não há itens encontrados */}
            {!loading && !error && loans && loans.length === 0 && (
              <div className="empty-state">
                <IonIcon icon={alertCircleOutline} size="large" />
                <p>Nenhum item aguardando devolução.</p>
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

          {[
            // Unindo os arrays e criando um campo de data comum
            ...loans.map((loan) => ({
              tipo: "emprestimo",
              data_evento: new Date(`${loan.data_emprestimo}`),
              ...loan,
            }))
          ]
            // Filtrando apenas os itens com status "Devolvido"
            .filter((item) => item.status === "Devolvido" && item.visto === null)
            // Ordenando tudo por data/hora do mais recente para o mais antigo
            .sort((a, b) => b.data_evento.getTime() - a.data_evento.getTime())
            // Renderizando os itens filtrados
            .map((item, index) => (
              <IonItem
                style={{ marginLeft: '-60px' }}
                routerLink={`/avaliardev/${item.id_emprestimo}`}  // Redireciona para a página com o id_emprestimo
                routerDirection="forward"
              >
                <img src={item.foto_ferramenta} alt={item.nome_ferramenta} className="imagem-ferramenta" />
                <IonAvatar slot="start"></IonAvatar>
                <IonLabel style={{ marginLeft: '0px' }}>
                  <h2>{item.nome_ferramenta}</h2>
                  <p>Retirado dia: {new Date(item.data_emprestimo).toLocaleDateString('pt-BR')} às {new Date(item.data_emprestimo).toLocaleTimeString('pt-BR')}</p>
                  <p>Por: {item.nome_usuario}</p>
                  <p>Devolvido dia: {new Date(item.data_devolucao).toLocaleDateString('pt-BR')} às {new Date(item.data_devolucao).toLocaleTimeString('pt-BR')}</p>
                  <p>Estado: {item.status}</p>
                  <p>Quantidade: {item.quantidade}</p>
                </IonLabel>
              </IonItem>
            ))
          }
        </IonCard>
      </IonContent>
    </IonSplitPane>
  );
};

export default AvaliarDevolucao;