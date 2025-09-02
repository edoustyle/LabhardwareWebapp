import {
  IonButtons, IonContent, IonHeader, IonMenuButton,
  IonTitle, IonToolbar, IonIcon, IonButton, IonSplitPane,
  IonList, IonItem, IonLabel, IonSelect, IonSelectOption, IonRow,
  IonPopover, IonAlert, IonCard, IonSearchbar, IonImg, IonSpinner
} from '@ionic/react';
import { useState, useEffect } from 'react';
import axios from 'axios';
import MenuAdm from '../components/MenuAdm';
import NotificationIcon from '../components/NotificationIcon';
import LogoutButton from '../components/LogoutButton';
import { useHistory } from 'react-router-dom';
import {
  funnelOutline, createOutline, trashOutline, alertCircleOutline,
  lockClosedOutline, lockOpenOutline, eyeOutline
} from 'ionicons/icons';
import './EditarRemover.css';
import { toast } from 'react-toastify';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

interface Ferramenta {
  id: string;
  nome: string;
  foto: string;
  estado: string;
  preco: number | null;
  categoria: string;
  finalidade: string;
  bloqueado: boolean;
  quantidade_total: number;
}

const EditarFerramentas: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ferramentas, setFerramentas] = useState<Ferramenta[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroFinalidade, setFiltroFinalidade] = useState('');
  const [filtroBloqueado, setFiltroBloqueado] = useState<'todos' | 'bloqueadas' | 'desbloqueadas'>('todos');
  const [showPopover, setShowPopover] = useState(false);
  const [popoverEvent, setPopoverEvent] = useState<any>(null);
  const [showAlert, setShowAlert] = useState<{
    show: boolean;
    ferramentaId?: string;
    tipoAcao?: 'bloquear' | 'excluir';
  }>({ show: false });
  const history = useHistory();

  const fetchFerramentas = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get('/api/ferramentas');
      const FerramentasComStatus = await Promise.all(
        response.data.map(async (ferramenta: Ferramenta) => {
          // Verifica o status de bloqueio de cada usuário
          const bloqueado = await verificarBloqueio(ferramenta.id);
          return { ...ferramenta, bloqueado };
        })
      );
      setFerramentas(FerramentasComStatus);
    } catch (error) {
      console.error('Erro ao buscar ferramentas:', error);
      setError('Falha ao carregar dados do dashboard');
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

  // 1. Primeiro, defina seus tipos de erro
  type FerramentaError =
    | 'FERRAMENTA_EM_CARRINHO'
    | 'FERRAMENTA_EMPRESTADA'
    | 'FERRAMENTA_EM_USO'
    | 'ERRO_DESCONHECIDO';

  // 2. Mapeamento completo de mensagens
  const errorMessages: Record<FerramentaError, string> = {
    FERRAMENTA_EM_CARRINHO: 'Não é possível remover: ferramenta está no carrinho de usuários',
    FERRAMENTA_EMPRESTADA: 'Não é possível remover: ferramenta está emprestada no momento',
    FERRAMENTA_EM_USO: 'Não é possível remover: ferramenta está em uso no sistema',
    ERRO_DESCONHECIDO: 'Ocorreu um erro ao tentar remover a ferramenta'
  };

  // 3. Função para identificar o tipo de erro
  const getErrorType = (error: any): FerramentaError => {
    if (!error) return 'ERRO_DESCONHECIDO';

    // Verifica erros do axios
    if (error.response?.data?.error) {
      const serverError = error.response.data.error;
      if (serverError in errorMessages) {
        return serverError as FerramentaError;
      }
    }

    // Verifica erros diretos do backend
    if (typeof error === 'string' && error in errorMessages) {
      return error as FerramentaError;
    }

    return 'ERRO_DESCONHECIDO';
  };

  const handleRemoverFerramenta = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.delete(`/api/ferramenta/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.data.success) {
        toast.success('Ferramenta removida com sucesso!');
        // Atualizar lista de ferramentas
        setFerramentas(ferramentas.filter(ferramenta => ferramenta.id !== id));
      } else {
        // Trata erros retornados no response.data
        const errorType = getErrorType(response.data.error);
        toast.error(errorMessages[errorType]);
      }
    } catch (error) {
      // Trata erros de requisição
      const errorType = getErrorType(error);
      toast.error(errorMessages[errorType]);

      console.error('Erro detalhado:', error);
    }
  };

  const verificarBloqueio = async (ferramentaId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Token não encontrado.');

      // Faz a requisição para verificar o status de bloqueio
      const response = await axios.get(`/api/ferramenta/${ferramentaId}/status-bloqueio`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // Retorna o status de bloqueio (true ou false)
      return response.data.bloqueado;
    } catch (error) {
      console.error('Erro ao verificar status de bloqueio:', error);
      throw error;
    }
  };

  const handleBloquearFerramenta = async (ferramentaId: string, motivo: string, multa?: number) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      // Busca o ID do administrador logado
      const response = await axios.get('/api/user', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const userId = response.data.id; // ID do administrador

      // Faz a requisição para bloquear o usuário
      await axios.post('/api/bloqueios-ferramentas', {
        ferramenta_id: ferramentaId,
        ferramenta_nome: ferramentas.find(f => f.id === ferramentaId)?.nome,
        bloqueado: true,
        motivo: motivo,
        administrador_id: userId,
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // Atualiza o estado local
      setFerramentas(ferramentas.map(ferramenta =>
        ferramenta.id === ferramentaId ? { ...ferramenta, bloqueado: true } : ferramenta
      ));
    } catch (error) {
      console.error('Erro ao bloquear usuário:', error);
    }
  };

  const handleDesbloquearFerramenta = async (id: string) => {
    try {
      await axios.put(`/api/ferramenta/${id}/desbloquear`);
      setFerramentas(ferramentas.map(ferramenta => ferramenta.id === id ? { ...ferramenta, bloqueado: false } : ferramenta));
    } catch (error) {
      console.error('Erro ao desbloquear usuário:', error);
    }
  };

  const filteredFerramentas = ferramentas.filter(ferramenta =>
    ferramenta.nome.toLowerCase().includes(searchTerm.toLowerCase()) &&
    (!filtroCategoria || ferramenta.categoria === filtroCategoria) &&
    (!filtroEstado || ferramenta.estado === filtroEstado) &&
    (!filtroFinalidade || ferramenta.finalidade === filtroFinalidade) &&
    (filtroBloqueado === 'todos' ||
      (filtroBloqueado === 'bloqueadas' && ferramenta.bloqueado) ||
      (filtroBloqueado === 'desbloqueadas' && !ferramenta.bloqueado))
  ).sort((a, b) => a.nome.localeCompare(b.nome));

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
                <IonTitle className="welcome-title">Itens Cadastrados</IonTitle>
                <IonButtons slot="end" className="scrollable-buttons">
                  <NotificationIcon />
                  <LogoutButton />
                </IonButtons>
              </div>
            </div>
          </IonToolbar>
          {/* Container do Toast posicionado após o IonToolbar */}
          <ToastContainer
            position="top-center"
            autoClose={5000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
            toastStyle={{
              fontSize: '16px',
              marginTop: '50px' // Ajuste para não sobrepor o header
            }}
          />
        </IonHeader>

        <IonCard>
          <IonToolbar>
            <IonSearchbar placeholder="Pesquisar" onIonChange={handleSearch} />
            <IonButtons slot="end">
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
              >
                <IonContent>
                  {/* Filtros */}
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
                    <IonSelectOption value="kit_comp">Kit de Componentes</IonSelectOption>
                    <IonSelectOption value="conj_ferra">Conjunto de Ferramentas</IonSelectOption>
                    <IonSelectOption value="outros">Outros</IonSelectOption>
                    {/* Outras opções */}
                  </IonSelect>
                  <IonSelect placeholder="Estado" onIonChange={e => setFiltroEstado(e.detail.value)}>
                    <IonSelectOption value="">Todos</IonSelectOption>
                    <IonSelectOption value="bom">Bom</IonSelectOption>
                    <IonSelectOption value="regular">Regular</IonSelectOption>
                    <IonSelectOption value="indisponivel">Indisponível</IonSelectOption>
                    <IonSelectOption value="danificado">Danificado</IonSelectOption>
                    {/* Outras opções */}
                  </IonSelect>
                  <IonSelect placeholder="Finalidade" onIonChange={e => setFiltroFinalidade(e.detail.value)}>
                    <IonSelectOption value="">Todas</IonSelectOption>
                    <IonSelectOption value="Venda">Venda</IonSelectOption>
                    <IonSelectOption value="Empréstimo">Empréstimo</IonSelectOption>
                    {/* Outras opções */}
                  </IonSelect>
                  <IonSelect
                    placeholder="Status de Bloqueio"
                    value={filtroBloqueado}
                    onIonChange={e => setFiltroBloqueado(e.detail.value)}
                  >
                    <IonSelectOption value="todos">Todos</IonSelectOption>
                    <IonSelectOption value="bloqueadas">Bloqueadas</IonSelectOption>
                    <IonSelectOption value="desbloqueadas">Desbloqueadas</IonSelectOption>
                  </IonSelect>
                  <IonButton
                    expand="full"
                    onClick={() => setShowPopover(false)}
                    className='custom-botex'>
                    Aplicar
                  </IonButton>
                </IonContent>
              </IonPopover>
            </IonButtons>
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
            {/* Exibe mensagem quando não há ferramentas encontradas */}
            {!loading && !error && ferramentas && ferramentas.length === 0 && (
              <div className="empty-state">
                <IonIcon icon={alertCircleOutline} size="large" />
                <p>Nenhum item encontrado.</p>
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
            {filteredFerramentas.map((ferramenta) => {
              return (
                <IonItem key={ferramenta.id} className="usuario-item">
                  {/* Conteúdo principal (imagem + info) */}
                  <div className="usuario-content">
                    <IonImg
                      src={ferramenta.foto}
                      alt={ferramenta.nome}
                      className="imagem-ferramenta"
                    />

                    <div className="usuario-info">
                      <IonLabel>
                        <h2>{ferramenta.nome}</h2>
                        <p>
                          {ferramenta.finalidade === 'Ambos' ? 'Compra e Venda' :
                            ferramenta.finalidade === 'Venda' ? 'Somente Compra' :
                              ferramenta.finalidade === 'Empréstimo' ? 'Somente Empréstimo' :
                                ferramenta.finalidade}
                        </p>
                        <p>{ferramenta.bloqueado ? 'Bloqueado' : 'Ativo'}</p>
                        <p>Estado: {ferramenta.estado}</p>
                        <p>Estoque: {ferramenta.quantidade_total} unidades</p>
                        <p>{ferramenta.finalidade === 'Venda' ? `R$ ${ferramenta.preco}` : ''}</p>
                      </IonLabel>
                    </div>
                  </div>
                  <div className='usuario-actions' >
                    {/* Botão de Detalhes */}
                    <IonButton
                      fill="clear"
                      onClick={() => history.push(`/detalhes-componentes/${ferramenta.id}`)}
                    >
                      <IonIcon icon={eyeOutline} slot="icon-only" />
                    </IonButton>
                    {/* Botão de Bloquear/Desbloquear */}
                    {ferramenta.bloqueado ? (
                      <IonButton
                        fill="clear"
                        onClick={() => handleDesbloquearFerramenta(ferramenta.id)}
                      >
                        <IonIcon icon={lockOpenOutline} color="success" slot="icon-only" />
                      </IonButton>
                    ) : (
                      <IonButton
                        fill="clear"
                        onClick={() => setShowAlert({ show: true, tipoAcao: 'bloquear', ferramentaId: ferramenta.id })}
                      >
                        <IonIcon icon={lockClosedOutline} color="warning" slot="icon-only" />
                      </IonButton>
                    )}
                    {/* Botão de Editar */}
                    <IonButton
                      fill="clear"
                      onClick={() => {
                        history.push(`/editar/${ferramenta.id}`);
                      }}>
                      <IonIcon icon={createOutline} style={{ color: 'cyan' }} slot='icon-only' />
                    </IonButton>
                    {/* Botão de Remover */}
                    <IonButton
                      fill="clear"
                      onClick={() => setShowAlert({ show: true, tipoAcao: 'excluir', ferramentaId: ferramenta.id })}>
                      <IonIcon icon={trashOutline} color="danger" slot='icon-only' />
                    </IonButton>
                  </div>
                </IonItem>
              );
            })}
          </IonList>
        </IonCard>
        <IonAlert
          isOpen={showAlert.show}
          onDidDismiss={() => setShowAlert({ show: false })}
          header={
            showAlert.tipoAcao === 'bloquear' ? 'Bloquear Ferramenta'
              : 'Confirmar Exclusão'}
          message={
            showAlert.tipoAcao === 'bloquear' ? 'Digite o motivo do bloqueio:'
              : 'Deseja realmente excluir este item?'}
          inputs={
            showAlert.tipoAcao === 'bloquear' ? [
              {
                name: 'motivo',
                type: 'text',
                placeholder: 'Motivo do bloqueio',
              },
            ] : []
          }
          buttons={[
            {
              text: 'Cancelar',
              role: 'cancel',
              handler: () => setShowAlert({ show: false }),
            },
            {
              text: 'Confirmar',
              handler: (data) => {
                if (showAlert.ferramentaId) {
                  if (showAlert.tipoAcao === 'bloquear') {
                    handleBloquearFerramenta(showAlert.ferramentaId, data.motivo);
                  } else if (showAlert.tipoAcao === 'excluir') {
                    handleRemoverFerramenta(showAlert.ferramentaId);
                  }
                }
              },
            },
          ]}
        />
      </IonContent>
    </IonSplitPane>
  );
};

export default EditarFerramentas;
