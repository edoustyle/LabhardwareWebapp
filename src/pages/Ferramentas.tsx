import {
  IonButtons, IonContent, IonHeader, IonMenuButton, IonTitle, IonSpinner,
  IonToolbar, IonIcon, IonButton, IonSplitPane, IonList, IonItem, IonLabel,
  IonSelect, IonSelectOption, IonPopover, IonCard, IonSearchbar, IonRow
} from '@ionic/react';
import { useState, useEffect } from 'react';
import axios from 'axios';
import Menu from '../components/Menu';
import LogoutButton from '../components/LogoutButton';
import NotificationIcon from '../components/NotificationIcon';
import BlockedStatus from '../components/BlockedStatus';
import SaldoIcon from '../components/SaldoIcon';
import CartButton from '../components/CardButton';
import TaxaStatus from '../components/TaxaStatus';
import { useHistory } from 'react-router-dom';
import { funnelOutline, alertCircleOutline } from 'ionicons/icons';
import './Ferramentas.css';

interface Ferramenta {
  nome: string;
  foto: string;
  estado: string;
  preco: number | null;
  categoria: string;
  finalidade: string;
  id_ferramenta: number;
  quantidade_total: number;
}

const Ferramentas: React.FC = () => {
  const [ferramentas, setFerramentas] = useState<Ferramenta[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroFinalidade, setFiltroFinalidade] = useState('');
  const [showPopover, setShowPopover] = useState(false);
  const [aplicarFiltros, setAplicarFiltros] = useState(false);
  const [cartItems, setCartItems] = useState<Ferramenta[]>([]);
  const history = useHistory();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [popoverEvent, setPopoverEvent] = useState<any>(null);

  const fetchFerramentas = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get('/api/ferramentas');
      setFerramentas(response.data);
    } catch (error) {
      console.error('Erro ao buscar ferramentas:', error);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchFerramentas();
  }, []);

  const handleSearch = (e: any) => {
    setSearchTerm(e.target.value);
  };

  const filteredFerramentas = ferramentas.filter(ferramenta =>
    ferramenta.nome.toLowerCase().includes(searchTerm.toLowerCase()) &&
    (!filtroCategoria || ferramenta.categoria === filtroCategoria) &&
    (!filtroEstado || ferramenta.estado === filtroEstado) &&
    (!filtroFinalidade || ferramenta.finalidade === filtroFinalidade)
  );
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
                <IonTitle className="welcome-title">Todos os Itens</IonTitle>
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
        <IonCard>
          <IonToolbar>
            <IonSearchbar placeholder="Pesquisar" onIonChange={handleSearch} />
            <IonButtons slot='end'>
              <IonButton onClick={(e) => {
                setPopoverEvent(e.nativeEvent);
                setShowPopover(true);
              }}>
                <IonIcon icon={funnelOutline} />
                <IonLabel>Filtros</IonLabel>
              </IonButton>
              <IonPopover
                isOpen={showPopover}
                onDidDismiss={() => setShowPopover(false)}
                event={popoverEvent}
                side="bottom"  // Aparece abaixo do botão
                alignment="end"  // Alinha com a esquerda do botão
                arrow={false}  // Remove a seta se não quiser
              >
                <IonContent>
                  <IonSelect placeholder="Categoria" onIonChange={e => setFiltroCategoria(e.detail.value)}>
                    <IonSelectOption value="">Todas</IonSelectOption>
                    <IonSelectOption value="eletricas">Ferramentas Elétricas</IonSelectOption>
                    <IonSelectOption value="manuais">Ferramentas Manuais</IonSelectOption>
                    <IonSelectOption value="medicao">Instrumentos de Medição</IonSelectOption>
                    <IonSelectOption value="fixadores">Fixadores</IonSelectOption>
                    <IonSelectOption value="eletronicos">Componentes Eletrônicos</IonSelectOption>
                    <IonSelectOption value="placas">Placas de Circuito</IonSelectOption>
                    <IonSelectOption value="soldagem">Ferramentas de Soldagem</IonSelectOption>
                    <IonSelectOption value="isolamento">Materiais de Isolamento</IonSelectOption>
                    <IonSelectOption value="conexao">Componentes de Conexão</IonSelectOption>
                    <IonSelectOption value="armazenamento">Armazenamento</IonSelectOption>
                    <IonSelectOption value="kit_Comp">Kit de Componentes</IonSelectOption>
                    <IonSelectOption value="conj_ferra">Conjunto de Ferramentas</IonSelectOption>
                    <IonSelectOption value="outros">Outros</IonSelectOption>
                  </IonSelect>
                  <IonSelect placeholder="Estado" onIonChange={e => setFiltroEstado(e.detail.value)}>
                    <IonSelectOption value="">Todos</IonSelectOption>
                    <IonSelectOption value="bom">Bom</IonSelectOption>
                    <IonSelectOption value="regular">Regular</IonSelectOption>
                    <IonSelectOption value="danificado">Danificado</IonSelectOption>
                    <IonSelectOption value="indisponivel">Indisponível</IonSelectOption>
                  </IonSelect>
                  <IonSelect placeholder="Finalidade" onIonChange={e => setFiltroFinalidade(e.detail.value)}>
                    <IonSelectOption value="">Todas</IonSelectOption>
                    <IonSelectOption value="Venda">Compra</IonSelectOption>
                    <IonSelectOption value="Empréstimo">Empréstimo</IonSelectOption>
                  </IonSelect>
                  <IonButton
                    expand="full"
                    onClick={() => {
                      setShowPopover(false); // Fecha o popover após aplicar os filtros
                    }}
                    className='custom-botex'>Fechar</IonButton>
                </IonContent>
              </IonPopover>
            </IonButtons>
          </IonToolbar>
          <IonRow style={{ alignItems: 'center', justifyContent: 'center', marginTop: '10px' }}>
            {loading && (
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
                    onClick={fetchFerramentas}
                    fill="solid"
                    color="primary"
                    className="retry-button"
                  >
                    Tentar novamente
                  </IonButton>
                </div>
              </div>
            )}

            {!loading && !error && ferramentas.length === 0 && (
              <div className="empty-state">
                <IonIcon icon={alertCircleOutline} size="large" />
                <p>Nenhuma ferramenta encontrada.</p>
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
            {filteredFerramentas
              .sort((a, b) => {
                // 1. Regra de disponibilidade
                const aDisponivel = a.estado !== 'indisponivel' && a.quantidade_total > 0;
                const bDisponivel = b.estado !== 'indisponivel' && b.quantidade_total > 0;

                if (!aDisponivel && bDisponivel) return 1;
                if (aDisponivel && !bDisponivel) return -1;

                // 2. Ordenação alfabética para itens com mesma disponibilidade
                return a.nome.localeCompare(b.nome);
              })
              .map(ferramenta => (
                <IonItem key={ferramenta.nome} button onClick={() => history.push(`/detalhes/${ferramenta.id_ferramenta}`)}>
                  <img src={ferramenta.foto} alt={ferramenta.nome} className="imagem-ferramenta" />
                  <IonLabel>
                    <h2 style={{ fontSize: '20px' }}>{ferramenta.nome}</h2>
                    <p>
                      {ferramenta.finalidade === 'Venda' ? 'Somente Compra' :
                        ferramenta.finalidade === 'Empréstimo' ? 'Somente Empréstimo' :
                          ferramenta.finalidade}
                    </p>
                    <p>Estado atual: {ferramenta.estado}</p>
                    <p
                      style={{
                        color: ferramenta.estado === 'indisponivel' || ferramenta.quantidade_total === 0 ? 'red' : 'green',
                        fontSize: '20px',
                        fontWeight: 'bold',
                      }}
                    >
                      {ferramenta.estado === 'indisponivel' || ferramenta.quantidade_total === 0
                        ? 'Indisponível'
                        : ferramenta.finalidade === 'Venda'
                          ? `R$ ${ferramenta.preco}`
                          : ''}
                    </p>
                  </IonLabel>
                </IonItem>
              ))}
          </IonList>
        </IonCard>
      </IonContent>
    </IonSplitPane>
  );
};

export default Ferramentas;