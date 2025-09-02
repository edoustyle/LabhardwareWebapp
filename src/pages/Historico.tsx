import {
  IonButtons, IonSearchbar, IonSelect, IonSelectOption, IonBadge,
  IonContent, IonHeader, IonMenuButton, IonTitle, IonToolbar, IonIcon, IonSpinner,
  IonSplitPane, IonItem, IonAvatar, IonLabel, IonCard, IonButton, IonRow, IonList,
  IonImg
} from '@ionic/react';
import { useParams } from 'react-router';
import './Historico.css';
import Menu from '../components/Menu';
import LogoutButton from '../components/LogoutButton';
import SaldoIcon from '../components/SaldoIcon';
import CartButton from '../components/CardButton';
import BlockedStatus from '../components/BlockedStatus';
import NotificationIcon from '../components/NotificationIcon';
import TaxaStatus from '../components/TaxaStatus';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { alertCircleOutline, timeOutline, checkmarkDoneOutline } from 'ionicons/icons';

interface Loan {
  id_usuario: number;
  id_ferramenta: number;
  data_emprestimo: number;
  data_devolucao: number;
  status: string;
  visto: string;
  observ: string;
  nome_usuario: string;
  nome_ferramenta: string;
  foto_ferramenta: string;
}

interface Compra {
  id_venda: number;
  id_usuario: number;
  id_ferramenta: number;
  quantidade: number;
  valor_total: number;
  data_venda: number;
  nome_usuario: string;
  nome_ferramenta: string;
  foto_ferramenta: string;
}

// Defina um tipo de guarda para verificar se é um empréstimo
function isEmprestimo(item: any): item is Loan {
  return item.data_emprestimo !== undefined;
  return item.status !== undefined;
}
function isEmprestimo2(item: any): item is Loan {
  return item.status !== undefined;
}

const Historico: React.FC = () => {
  const { name } = useParams<{ name: string; }>();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [compras, setCompras] = useState<Compra[]>([]);
  const [searchText, setSearchText] = useState('');
  const [filter, setFilter] = useState('todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = (event: CustomEvent) => {
    setSearchText(event.detail.value);
  };

  const handleFilter = (event: CustomEvent) => {
    setFilter(event.detail.value);
  };

  const fetchLoansAndCompras = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      setLoading(true);
      setError(null);
      // Dispara todas as requisições em paralelo
      const [loansRes, comprasRes] = await Promise.allSettled([
        axios.get('/api/loans', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
        axios.get('/api/compras', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      // Verifica cada resposta individualmente e define os estados apenas se forem bem-sucedidas
      if (loansRes.status === 'fulfilled') {
        setLoans(loansRes.value.data);
      } else {
        console.error('Erro ao buscar empréstimos:', loansRes.reason);
      }

      if (comprasRes.status === 'fulfilled') {
        setCompras(comprasRes.value.data);
      } else {
        console.error('Erro ao buscar compras:', comprasRes.reason);
      }
    } catch (error) {
      console.error('Erro ao buscar informações:', error);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchLoansAndCompras();
  }, []);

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
      <Menu />
      <IonContent className="home-page-content">
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            {/* Container scrollável para os botões */}
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
                <IonTitle className="welcome-title">Meu Histórico</IonTitle>
                <IonButtons slot="end" className="scrollable-buttons">
                  <BlockedStatus />
                  <TaxaStatus />
                  <NotificationIcon />
                  <SaldoIcon />
                  <CartButton />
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
              <IonSelectOption value="emprestimos">Empréstimos</IonSelectOption>
              <IonSelectOption value="Compras">Compras</IonSelectOption>
              <IonSelectOption value="Devolvido">Devolvido</IonSelectOption>
              <IonSelectOption value="Pendente">Pendente</IonSelectOption>
              <IonSelectOption value="Atrasado">Atrasado</IonSelectOption>
            </IonSelect>
          </IonToolbar>
          <IonRow style={{ alignItems: 'center', justifyContent: 'center', marginTop: '4px' }}>
            {loading && (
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
                    onClick={fetchLoansAndCompras}
                    fill="solid"
                    color="primary"
                    className="retry-button"
                  >
                    Tentar novamente
                  </IonButton>
                </div>
              </div>
            )}

            {!loading && !error && loans.length === 0 && (
              <div className="empty-state">
                <IonIcon icon={alertCircleOutline} size="large" />
                <p>Histórico não encontrado.</p>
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
          <IonList>
          {[
            // Unindo os arrays e criando um campo de data comum
            ...loans.map((loan) => ({
              tipo: "emprestimo",
              data_evento: new Date(loan.data_emprestimo),
              devolucao: new Date(loan.data_devolucao),
              ...loan,
            })),
            ...compras.map((compra) => ({
              tipo: "compra",
              data_evento: new Date(compra.data_venda),
              ...compra,
            })),
          ]
            // Filtrando pelos critérios escolhidos
            .filter((item) =>
              item.nome_ferramenta.toLowerCase().includes(searchText.toLowerCase()) &&
              (filter === "todos" ||
                (filter === "emprestimos" && item.tipo === "emprestimo") ||
                (filter === "Compras" && item.tipo === "compra") ||
                (["Devolvido", "Pendente", "Atrasado"].includes(filter) && isEmprestimo2(item) && item.status === filter))
            )
            // Ordenando tudo por data/hora do mais recente para o mais antigo
            .sort((a, b) => {
              // Convertendo ambas as datas para timestamps
              const timeA = a.data_evento.getTime();
              const timeB = b.data_evento.getTime();

              // Ordena do mais recente para o mais antigo
              return timeB - timeA;
            })
            // Renderizando os itens misturados
            .map((item, index) => (
              <IonItem style={{ marginLeft: '-60px' }}>
                <IonImg src={item.foto_ferramenta} alt={item.nome_ferramenta} className="imagem-ferramenta" />
                <IonAvatar slot="start"></IonAvatar>
                <IonLabel style={{ marginLeft: '0px' }}>
                  <h2>{item.nome_ferramenta}</h2>
                  {isEmprestimo(item) ? (
                    item.status === 'Devolvido' ? (
                      <>
                        <p>Retirado dia: {item.data_evento.toLocaleDateString('pt-BR')} às {item.data_evento.toLocaleTimeString('pt-br')}</p>
                        <p>Devolvido dia: {item.devolucao.toLocaleDateString('pt-br')} às {item.devolucao.toLocaleTimeString('pt-BR')}</p>
                        <p>Status: {getStatusBadge(item.status)}</p>
                        <p>Inspecionado por: {item.visto}</p>
                        <p>Observação: {item.observ || 'Nenhuma'}</p>
                      </>
                    ) : (
                      <>
                        <p>Retirado dia: {item.data_evento.toLocaleDateString('pt-BR')} às {item.data_evento.toLocaleTimeString('pt-BR')}</p>
                        <p>Por: {item.nome_usuario}</p>
                        <p>Status: {getStatusBadge(item.status)}</p>
                      </>
                    )
                  ) : (
                    <>
                      <p>Comprado em: {item.data_evento.toLocaleDateString('pt-BR')} às {item.data_evento.toLocaleTimeString('pt-BR')}</p>
                      <p>Quantidade: {item.quantidade}</p>
                      <p>Valor total: R$ {item.valor_total}</p>
                    </>
                  )}
                </IonLabel>
              </IonItem>
            ))
          }
          </IonList>
        </IonCard>
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">{name}</IonTitle>
          </IonToolbar>
        </IonHeader>
      </IonContent>
    </IonSplitPane>
  );
};

export default Historico;