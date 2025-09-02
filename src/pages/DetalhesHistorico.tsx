import React, { useState, useEffect } from 'react';
import {
  IonContent, IonText, IonCol, IonRow, IonImg, IonItem,
  IonHeader, IonSplitPane, IonMenuButton, IonTitle, IonToolbar,
  IonLabel, IonButtons, IonGrid, IonSpinner, IonButton, IonIcon
} from '@ionic/react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import './DetalhesNotificacao.css';
import MenuAdm from '../components/MenuAdm';
import NotificationIcon from '../components/NotificationIcon';
import LogoutButton from '../components/LogoutButton';
import { alertCircleOutline, notifications } from 'ionicons/icons';

interface Notificacoes {
  id_notificacao: number;
  id_usuario: number;
  mensagem: string;
  tipo: string;
  dados: DadosNotificacao;
  acao_tomada: string;
  id_relacionado: number;
  lida: boolean;
  data_envio: string;
}

interface DadosNotificacao {
  id_ferramenta: number;
  usuario_id: number;
  valor: number;
}

const DetalhesHistorico: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [notificacao, setNotificacao] = useState<any>(null);
  const [ferramenta, setFerramenta] = useState<any>(null);
  const [venda, setVenda] = useState<any>();
  const [emprestado, setEmprestado] = useState<any>();
  const [fundos, setFundos] = useState<any>(null);
  const [nomeUsuario, setNomeUsuario] = useState<any>(null);
  const [multaStatus, setMultaStatus] = useState();
  const [userId, setUserId] = useState();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchNotificacao = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`/api/historico-inventario/detalhes/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setNotificacao(response.data);
      console.log("Notificação carregada:", response.data);

    } catch (error: any) {
      if (error.response?.status === 403) {
        alert('Sua sessão expirou. Faça login novamente.');
        window.location.href = '/login';
      } else {
        console.error('Erro ao buscar detalhes da notificação:', error);
      }
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchNotificacao();
  }, [id]);

  useEffect(() => {
    const fetchBlockedStatus = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        // Busca o ID do usuário
        const response = await axios.get('/api/user', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const userId = response.data.id;
        setUserId(userId);
        if (userId) {
          // Verifica o status de bloqueio
          const bloqueioResponse = await axios.get(`/api/usuario/${userId}/status-multa`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          setMultaStatus(bloqueioResponse.data.multa_status);
        }
      } catch (error) {
        console.error('Erro ao verificar status de bloqueio:', error);
      }
    };

    fetchBlockedStatus();
  }, []);

  // Aguarda `notificacao` ser carregada antes de buscar o status do pedido
  useEffect(() => {
    if (notificacao?.tipo == 'adicao_ferramenta' || notificacao?.tipo == 'edicao_ferramenta') {
      if (notificacao?.id_relacionado) {
        const fetchStatus = async () => {
          try {
            const id_ferramenta = notificacao.id_relacionado;
            const response2 = await axios.get(`/api/ferramenta/${id_ferramenta}`);
            setFerramenta(response2.data);
            console.log("Ferramenta carregada:", response2.data);

          } catch (error) {
            console.error('Erro ao buscar status do pedido:', error);
          }
        };
        fetchStatus();
      }
    }
    else if (notificacao?.tipo == 'emprestimo') {
      if (notificacao?.id_relacionado) {
        const fetchStatus = async () => {
          try {
            const id_ferramenta = notificacao.dados.id_ferramenta;
            const response2 = await axios.get(`/api/ferramenta/${id_ferramenta}`);
            setFerramenta(response2.data);
            console.log("Ferramenta carregada:", response2.data);

            const response4 = await axios.get(`/api/loans/${notificacao.id_relacionado}`);
            console.log("Resposta do pedido emprestado:", response4.data); // Verifica os dados recebidos
            setEmprestado(response4.data);
          } catch (error) {
            console.error('Erro ao buscar status do pedido:', error);
          }
        };
        fetchStatus();
      }
    }
    else if (notificacao?.tipo == 'venda') {
      if (notificacao?.id_relacionado) {
        const fetchStatus = async () => {
          try {
            const id_ferramenta = notificacao.dados.id_ferramenta;
            const response2 = await axios.get(`/api/ferramenta/${id_ferramenta}`);
            setFerramenta(response2.data);
            console.log("Ferramenta carregada:", response2.data);

            const response4 = await axios.get(`/api/venda/${notificacao.id_relacionado}`);
            console.log("Resposta do pedido emprestado:", response4.data); // Verifica os dados recebidos
            setVenda(response4.data);
          } catch (error) {
            console.error('Erro ao buscar status do pedido:', error);
          }
        };
        fetchStatus();
      }
    }
  }, [notificacao]);

  return (
    <IonSplitPane>
      <MenuAdm />
      <IonContent className='detalhes-notif-content'>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            <IonTitle className="title">Detalhes do Uso</IonTitle>
            <IonButtons slot="end">
              <NotificationIcon />
              <LogoutButton />
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        <IonRow style={{ alignItems: 'center', justifyContent: 'center' }}>
          {(loading || !notificacao) && (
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
                  onClick={fetchNotificacao}
                  fill="solid"
                  color="primary"
                  className="retry-button"
                >
                  Tentar novamente
                </IonButton>
              </div>
            </div>
          )}
          {/* Exibe mensagem quando não há detalhes encontradas */}
          {!loading && !error && notificacao && [notificacao].length === 0 && (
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
        <IonGrid className='custom-grid26'>
          {notificacao && (
            <IonRow className='custom-row26'>
              <IonLabel>
                <IonItem>
                  <IonCol>
                    <IonItem className='mensagem'><h2>{notificacao.mensagem}</h2></IonItem>
                    <p>Data de Envio: {new Date(notificacao.data_envio).toLocaleString()}</p>
                  </IonCol>
                </IonItem>
                {ferramenta && (
                  <IonRow>
                    <IonCol sizeMd='4' className='image-col'>
                      <div className="image-container26">
                        {ferramenta.foto && (
                          <IonImg src={ferramenta.foto} className="image-preview26" />
                        )}
                      </div>
                    </IonCol>
                    <IonCol sizeMd='8' className='content-col'>
                      <IonItem>
                        <IonCol className='dados-ferramenta'>
                          <h3>Nome: <IonText style={{ color: '#6d6d6d' }}> {ferramenta.nome}</IonText></h3>

                          {/* Mostrar categoria */}
                          {ferramenta.categoria === 'placas' && (
                            <h3>Categoria: <IonText style={{ color: '#6d6d6d' }}> Placas de Circuito</IonText></h3>
                          )}
                          {ferramenta.categoria === 'eletricas' && (
                            <h3>Categoria: <IonText style={{ color: '#6d6d6d' }}> Ferramentas Elétricas</IonText></h3>
                          )}
                          {ferramenta.categoria === 'manuais' && (
                            <h3>Categoria: <IonText style={{ color: '#6d6d6d' }}> Ferramentas Manuais</IonText></h3>
                          )}
                          {ferramenta.categoria === 'medicao' && (
                            <h3>Categoria: <IonText style={{ color: '#6d6d6d' }}> Instrumentos de Medição</IonText></h3>
                          )}
                          {ferramenta.categoria === 'fixadores' && (
                            <h3>Categoria: <IonText style={{ color: '#6d6d6d' }}> Fixadores</IonText></h3>
                          )}
                          {ferramenta.categoria === 'soldagem' && (
                            <h3>Categoria: <IonText style={{ color: '#6d6d6d' }}> Ferramentas de Soldagem</IonText></h3>
                          )}
                          {ferramenta.categoria === 'isolamento' && (
                            <h3>Categoria: <IonText style={{ color: '#6d6d6d' }}> Materiais de Isolamento</IonText></h3>
                          )}
                          {ferramenta.categoria === 'conexao' && (
                            <h3>Categoria: <IonText style={{ color: '#6d6d6d' }}> Componentes de Conexão</IonText></h3>
                          )}
                          {ferramenta.categoria === 'armazenamento' && (
                            <h3>Categoria: <IonText style={{ color: '#6d6d6d' }}> Armazenamento</IonText></h3>
                          )}
                          {ferramenta.categoria === 'kit_comp' && (
                            <h3>Categoria: <IonText style={{ color: '#6d6d6d' }}> Kit de Componentes</IonText></h3>
                          )}
                          {ferramenta.categoria === 'conj_ferra' && (
                            <h3>Categoria: <IonText style={{ color: '#6d6d6d' }}> Conjunto de Ferramentas</IonText></h3>
                          )}
                          {ferramenta.categoria === 'outros' && (
                            <h3>Categoria: <IonText style={{ color: '#6d6d6d' }}> Outros</IonText></h3>
                          )}

                          <h3>Estado: <IonText style={{ color: '#6d6d6d' }}> {ferramenta.estado}</IonText></h3>

                          {/* Condições para notificacao.tipo */}
                          {notificacao.tipo !== 'emprestimo' && notificacao.tipo !== 'venda' && notificacao.tipo !== 'avaliacao' && (
                            <>
                              <h3>Quantidade: <IonText style={{ color: '#6d6d6d' }}> {ferramenta.quantidade_total}</IonText></h3>
                              <h3>Preço: <IonText style={{ color: '#6d6d6d' }}> {ferramenta.preco} R$</IonText></h3>
                              <h3>Finalidade: <IonText style={{ color: '#6d6d6d' }}> {ferramenta.finalidade}</IonText></h3>
                            </>
                          )}

                          {(notificacao.tipo === 'venda' && venda) && (
                            <>
                              <h3>Quantidade: <IonText style={{ color: '#6d6d6d' }}> {venda.quantidade}</IonText></h3>
                              <h3>Preço Total: <IonText style={{ color: '#6d6d6d' }}> {venda.valor_total}</IonText></h3>
                            </>
                          )}

                          {((notificacao.tipo === 'emprestimo' || notificacao.tipo === 'avaliacao') && emprestado) && (
                            <h3>Quantidade: <IonText style={{ color: '#6d6d6d' }}> {emprestado.quantidade}</IonText></h3>
                          )}
                        </IonCol>
                      </IonItem>
                    </IonCol>
                  </IonRow>
                )}
              </IonLabel>
            </IonRow>
          )}
        </IonGrid>
      </IonContent>
    </IonSplitPane>
  );
};

export default DetalhesHistorico;