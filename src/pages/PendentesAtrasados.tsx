import {
  IonButtons, IonSearchbar, IonAlert, IonSelect, IonSelectOption, IonRow,
  IonContent, IonHeader, IonMenuButton, IonTitle, IonToolbar, IonIcon, IonButton,
  IonSplitPane, IonItem, IonAvatar, IonLabel, IonCard, IonBadge, IonSpinner
} from '@ionic/react';
import { useParams } from 'react-router';
import { checkmarkOutline, checkmarkDoneOutline, timeOutline, alertCircleOutline } from 'ionicons/icons';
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
function isEmprestimo(item: any): item is Loan {
  return item.data_emprestimo !== undefined;
  return item.status !== undefined;
}
function isEmprestimo2(item: any): item is Loan {
  return item.status !== undefined;
}

const PendenteAtrasados: React.FC = () => {
  const { name } = useParams<{ name: string; }>();
  const [userName, setUserName] = useState('');
  const [loans, setLoans] = useState<Loan[]>([]);
  const [showAlert, setShowAlert] = useState<{ show: boolean; emprestimoId?: number; quantidade?: number; }>({ show: false });
  const [searchText, setSearchText] = useState('');
  const [filter, setFilter] = useState('todos');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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

  const handleConfirmarDevolucao = async (id: number, quantidade: number) => {
    try {
      const now = new Date();
      const formattedDateTime = now.toISOString().replace('T', ' ').replace(/\..+/, '');
      console.log(formattedDateTime);
      await axios.put(`/api/confirmar-devolucao/${id}`, {
        status: 'Devolvido',
        data_devolucao: formattedDateTime, // Envia a data
      });
      setLoans(loans.filter(loan => loan.id_emprestimo !== id));
    } catch (error) {
      console.error('Erro ao remover ferramenta:', error);
    }
  };

  const getStatusBadge = (status: string) => {
    const safeStatus = (status || '').toLowerCase();
    switch (safeStatus) {
      case 'pendente':
        return <IonBadge color="warning"><IonIcon icon={timeOutline} /> {status}</IonBadge>;
      case 'danificado':
        return <IonBadge color="danger">Danificado</IonBadge>;
      case 'devolvido':
        return <IonBadge color="success"><IonIcon icon={checkmarkDoneOutline} /> {status}</IonBadge>;
      case 'bom':
        return <IonBadge color="success">{status}</IonBadge>;
      case 'atrasado':
        return <IonBadge color="danger">Atrasado</IonBadge>;
      case null:
        return <IonBadge color="medium">Sem Status</IonBadge>;
      default:
        return <IonBadge>{status}</IonBadge>;
    }
  };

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
                <IonTitle className="welcome-title">Empréstimos Pendentes/Atrasados</IonTitle>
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
            <IonSelect
              value={filter}
              onIonChange={handleFilter}
              placeholder="Filtrar por Tipo"
              style={{ marginLeft: '10px' }}
              className='custom-select'
            >
              <IonSelectOption value="todos">Todos</IonSelectOption>
              <IonSelectOption value="Pendente">Pendente</IonSelectOption>
              <IonSelectOption value="Atrasado">Atrasado</IonSelectOption>
            </IonSelect>
          </IonToolbar>

          <IonRow style={{ alignItems: 'center', justifyContent: 'center', marginTop: '10px' }}>
            {(loading) && (
              <div className="loading-overlay">
                <div className="loading-content">
                  <IonSpinner name="crescent" />
                  <p>Carregando empréstimos...</p>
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
            {/* Exibe mensagem quando não há ferramentas encontradas */}
            {!loading && !error && loans && loans.length === 0 && (
              <div className="empty-state">
                <IonIcon icon={alertCircleOutline} size="large" />
                <p>Nenhum item emprestado.</p>
                {searchText && (
                  <IonButton
                    onClick={() => setSearchText('')}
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
            // 🔹 Filtra para remover itens com status "Devolvido"
            .filter((item) => item.status !== "Devolvido")

            // Filtrando pelos critérios escolhidos
            .filter((item) =>
              item.nome_ferramenta.toLowerCase().includes(searchText.toLowerCase()) &&
              (filter === "todos" ||
                (["Pendente", "Atrasado"].includes(filter) && isEmprestimo2(item) && item.status === filter))
            )
            // Ordenando tudo por data/hora do mais recente para o mais antigo
            .sort((a, b) => b.data_evento.getTime() - a.data_evento.getTime())
            // Renderizando os itens misturados
            .map((item, index) => (
              <IonItem style={{ marginLeft: '-60px' }}>
                <img src={item.foto_ferramenta} alt={item.nome_ferramenta} className="imagem-ferramenta" />
                <IonAvatar slot="start"></IonAvatar>
                <IonLabel style={{ marginLeft: '0px' }}>
                  <h2>{item.nome_ferramenta}</h2>
                  <p>Retirado dia: {new Date(item.data_emprestimo).toLocaleDateString('pt-BR')} às {new Date(item.data_emprestimo).toLocaleTimeString('pt-BR')}</p>
                  <p>Por: {item.nome_usuario}</p>
                  <p>Estado: {getStatusBadge(item.status)}</p>
                  <p>Quantidade: {item.quantidade}</p>
                </IonLabel>
                <IonButtons slot="end">
                  {/* Botão de Confirmação */}
                  <IonButton onClick={() => setShowAlert({ show: true, emprestimoId: item.id_emprestimo, quantidade: item.quantidade })}>
                    <IonIcon icon={checkmarkOutline} color="success" />
                  </IonButton>
                </IonButtons>
              </IonItem>
            ))
          }
        </IonCard>
        <IonAlert
          isOpen={showAlert.show}
          onDidDismiss={() => setShowAlert({ show: false })}
          header={'Confirmar Devolução'}
          message={'Deseja realmente confirmar a devolução deste item?'}
          buttons={[
            {
              text: 'Cancelar',
              role: 'cancel',
              handler: () => setShowAlert({ show: false }),
            },
            {
              text: 'Confirmar',
              handler: () => {
                if (showAlert.emprestimoId && showAlert.quantidade !== undefined) {
                  handleConfirmarDevolucao(showAlert.emprestimoId, showAlert.quantidade);
                }
                setShowAlert({ show: false });
              },
            },
          ]}
        />
      </IonContent>
    </IonSplitPane>
  );
};

export default PendenteAtrasados;