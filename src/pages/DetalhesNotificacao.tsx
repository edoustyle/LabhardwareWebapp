import React, { useState, useEffect } from 'react';
import {
  IonContent, IonText, IonCol, IonRow, IonImg,
  IonItem, IonHeader, IonSplitPane, IonMenuButton, IonButton, IonIcon,
  IonTitle, IonToolbar, IonLabel, IonButtons, IonSpinner, IonGrid
} from '@ionic/react';
import { alertCircleOutline } from 'ionicons/icons';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import './DetalhesNotificacao.css';
import Menu from '../components/Menu';
import MenuAdm from '../components/MenuAdm';
import BlockedStatus from '../components/BlockedStatus';
import NotificationIcon from '../components/NotificationIcon';
import LogoutButton from '../components/LogoutButton';
import CartButton from '../components/CardButton';
import SaldoIcon from '../components/SaldoIcon';
import TaxaStatus from '../components/TaxaStatus';

interface Notificacoes {
  id_notificacao: number;
  id_usuario: number;
  mensagem: string;
  tipo_notificacao: string;
  dados: DadosNotificacao;
  acao_tomada: string;
  id_relacionado: number;
  lida: boolean;
  data_envio: string;
}

interface DadosNotificacao {
  quantidade: string;
  dataFormatada: string;
  id_ferramenta: number;
  usuario_id: number;
  valor: number;
}

const DetalhesNotificacao: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [notificacao, setNotificacao] = useState<Notificacoes | null>(null);
  const [ferramenta, setFerramenta] = useState<any>(null);
  const [usuarioTipo, setUsuarioTipo] = useState<any>(null);
  const [statusPedido, setStatusPedido] = useState<any>(null);
  const [valorSaldo, setValorSaldo] = useState<any>(null);
  const [nomeUsuario, setNomeUsuario] = useState<any>(null);
  const [multaStatus, setMultaStatus] = useState();
  const [userId, setUserId] = useState();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');

  const fetchNotificacao = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      setLoading(true);
      setError(null);
      const response3 = await axios.get('/api/user', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const nomeUser = response3.data.nome;
      const tipoUsuario = response3.data.tipo_usuario;
      //console.log("Tipo de usuário:", tipoUsuario);
      setUsuarioTipo(tipoUsuario);

      const response = await axios.get(`/api/notificacoes/detalhes/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setNotificacao(response.data);
      //console.log("Notificação carregada:", response.data);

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

  useEffect(() => {
    const fetchNome = async () => {
      try {
        const token = localStorage.getItem('token');
        //console.log(notificacao?.dados.usuario_id);
        if (!token) return;
        // Busca o ID do usuário
        const response3 = await axios.get(`/api/get-user/${notificacao?.dados.usuario_id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setNomeUsuario(response3.data.nome);
      } catch (error) {
        console.error('Erro ao buscar status do pedido:', error);
      }
    }
    fetchNome();
  }, [notificacao]);

  // Aguarda `notificacao` ser carregada antes de buscar o status do pedido
  useEffect(() => {
    if (notificacao?.tipo_notificacao == 'emprestimo') {
      if (notificacao?.id_relacionado) {
        const fetchStatus = async () => {
          try {
            const id_ferramenta = notificacao.dados.id_ferramenta;
            const response2 = await axios.get(`/api/ferramenta/${id_ferramenta}`);
            setFerramenta(response2.data);
            //console.log("Ferramenta carregada:", response2.data);

            const response4 = await axios.get(`/api/pedido-emprestado/${notificacao.id_relacionado}`);
            //console.log("Resposta do pedido emprestado:", response4.data); // Verifica os dados recebidos
            setStatusPedido(response4.data.status);
          } catch (error) {
            console.error('Erro ao buscar status do pedido:', error);
          }
        };
        fetchStatus();
      }
    }
    else if (notificacao?.tipo_notificacao == 'fundos') {
      if (notificacao?.id_relacionado) {
        const fetchStatus = async () => {
          try {
            const pedidoFundo = await axios.get(`/api/pedido-fundos/${notificacao.id_relacionado}`);
            //console.log("Resposta do pedido emprestado:", pedidoFundo.data); // Verifica os dados recebidos
            setStatusPedido(pedidoFundo.data.status);
          } catch (error) {
            console.error('Erro ao buscar status do pedido:', error);
          }
        };
        fetchStatus();
      }
    }

  }, [notificacao]);

  // Loga o status atualizado sempre que ele mudar
  useEffect(() => {
    if (statusPedido !== null) {
      //console.log("Status do Pedido atualizado:", statusPedido);
    }
  }, [statusPedido]);


  const handleRecusar = async (notificacao: Notificacoes) => {
    try {
      const hoje = new Date();
      const dataEmprestimo = hoje.toISOString().split('T')[0]; // Formato AAAA-MM-DD
      if (notificacao.tipo_notificacao == 'emprestimo') {
        await axios.put(`/api/notificacoes/emprestimo/${notificacao.id_notificacao}/acao`, {
          acao_tomada: 'recusado',
          quantidade: notificacao.dados.quantidade,
          nome_ferramenta: ferramenta.nome,
          dataFormatada: dataEmprestimo,
          id_ferramenta: notificacao.dados.id_ferramenta,
          id_usuario: notificacao.dados.usuario_id,
          idPedido: notificacao.id_relacionado
        });
        await axios.put(`/api/pedidos-emprestimo/${notificacao.id_relacionado}`, { status: 'recusado' });

        alert('Solicitação recusada com sucesso!');
      }
      else if (notificacao.tipo_notificacao == 'fundos') {
        await axios.put(`/api/notificacoes/fundos/${notificacao.id_notificacao}/acao`, {
          acao_tomada: 'recusado',
          quantidade: notificacao.dados.quantidade,
          nome_ferramenta: ferramenta.nome,
          dataFormatada: dataEmprestimo,
          id_ferramenta: notificacao.dados.id_ferramenta,
          id_usuario: notificacao.dados.usuario_id,
          idPedido: notificacao.id_relacionado
        });
        await axios.put(`/api/pedidos-fundos/${notificacao.id_relacionado}`, { status: 'recusado' });

        alert('Solicitação recusada com sucesso!');
      }

      window.location.reload(); // Atualiza a página para refletir a mudança
    } catch (error) {
      console.error('Erro ao recusar a solicitação:', error);
      alert('Erro ao recusar a solicitação.');
    }
  };

  const handleAceitar = async (notificacao: Notificacoes) => {
    try {
      const dataHora = new Date();
      const offset = dataHora.getTimezoneOffset() * 60000; // em ms
      const localISOTime = new Date(dataHora.getTime() - offset).toISOString().slice(0, 19).replace('T', ' ');

      console.log(localISOTime);

      if (notificacao?.tipo_notificacao == 'emprestimo') {
        // Atualiza a notificação para 'aceito'
        await axios.put(`/api/notificacoes/emprestimo/${notificacao.id_notificacao}/acao`, {
          acao_tomada: 'aceito',
          quantidade: notificacao.dados.quantidade,
          nome_ferramenta: ferramenta.nome,
          dataFormatada: localISOTime,
          id_ferramenta: notificacao.dados.id_ferramenta,
          id_usuario: notificacao.dados.usuario_id,
          idPedido: notificacao.id_relacionado
        });
        // Adiciona na tabela 'Emprestimos'
        await axios.post('/api/emprestimos', {
          id_usuario: notificacao.dados.usuario_id,
          id_ferramenta: notificacao.dados.id_ferramenta,
          data_emprestimo: localISOTime,
          data_devolucao: notificacao.dados.dataFormatada,
          status: 'pendente',
          quantidade: notificacao.dados.quantidade,
          nome_usuario: nomeUsuario,
          nome_ferramenta: ferramenta.nome
        });
        await axios.put(`/api/pedidos-emprestimo/${notificacao.id_relacionado}`, { status: 'aceito' });
        alert('Empréstimo registrado com sucesso!');
      }
      else if (notificacao?.tipo_notificacao == 'fundos') {
        // Adiciona na tabela 'Emprestimos'
        //console.log(notificacao.dados.valor);
        await axios.post('/api/add-fundos', {
          id_usuario: notificacao.dados.usuario_id,
          valor: notificacao.dados.valor,
          nome_usuario: nomeUsuario
        });
        await axios.put(`/api/notificacoes/fundos/${notificacao.id_notificacao}/acao`, {
          acao_tomada: 'aceito',
          valor: notificacao.dados.valor,
          dataFormatada: localISOTime,
          id_usuario: notificacao.dados.usuario_id,
          idPedido: notificacao.id_relacionado
        });
        await axios.put(`/api/pedidos-fundos/${notificacao.id_relacionado}`, { status: 'aceito' });
        alert('Fundo creditado com sucesso!');
      }

      window.location.reload(); // Atualiza a página
    } catch (error) {
      console.error('Erro ao aceitar a solicitação:', error);
      alert('Erro ao aceitar a solicitação.');
    }
  };

  // Atualiza o item pedido para 'aceito'
  const handleCancelar = async (notificacao: Notificacoes) => {
    try {
      if (notificacao.tipo_notificacao == 'emprestimo') {
        await axios.put(`/api/pedidos-emprestimo/${notificacao.id_relacionado}`, { status: 'cancelado' });
        alert('Pedido cancelado com sucesso!');
      }
      else if (notificacao.tipo_notificacao == 'fundos') {
        await axios.put(`/api/pedidos-fundos/${notificacao.id_relacionado}`, { status: 'cancelado' });
        alert('Pedido cancelado com sucesso!');
      }
      window.location.reload(); // Atualiza a página
    } catch (error) {
      console.error('Erro ao cancelar pedido:', error);
      alert('Falha ao cancelar o pedido.');
    }
  };

  const handlePagar = async (notificacao: Notificacoes) => {
    try {
      await axios.put(`/api/bloqueios/${notificacao.id_relacionado}/pagou`, {
        id_notificacao: notificacao.id_notificacao,
        id_usuario: userId
      });
      alert('Multa paga com sucesso!');
      window.location.reload(); // Atualiza a página
    } catch (error) {
      console.error('Erro ao pagar a multa:', error);
      // Verifica se o erro é uma resposta do backend
      if (axios.isAxiosError(error)) {
        // Exibe a mensagem de erro específica do backend
        const errorMessage = error.response?.data?.error || 'Falha ao pagar a multa.';
        alert(errorMessage);
      } else {
        // Exibe uma mensagem genérica caso o erro não seja do Axios
        alert('Falha ao pagar a multa.');
      }
    }
  };

  return (
    <IonSplitPane>
      {usuarioTipo === 'aluno' ? <Menu /> : <MenuAdm />}
      <IonContent className='detalhes-notif-content'>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            {/* Cabeçalho completo para alunos */}
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
                <IonTitle> Detalhes da Notificação </IonTitle>
                <IonButtons slot="end" className="scrollable-buttons">
                  {usuarioTipo === 'aluno' ? (
                    <>
                      <BlockedStatus />
                      <TaxaStatus />
                      <NotificationIcon />
                      <SaldoIcon />
                      <CartButton />
                      <LogoutButton />
                    </>
                  ) : (
                    <>
                      <NotificationIcon />
                      <LogoutButton />
                    </>
                  )}
                </IonButtons>
              </div>
            </div>
          </IonToolbar>
        </IonHeader>
        <IonGrid className='custom-grid26'>
          <IonRow style={{ alignItems: 'center', justifyContent: 'center' }}>
            {(loading || !notificacao) && (
              <div className="loading-overlay">
                <div className="loading-content">
                  <IonSpinner name="crescent" />
                  <p>Carregando notificação...</p>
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
            {/* Exibe mensagem quando não há ferramentas encontradas */}
            {!loading && !error && notificacao && [notificacao].length === 0 && (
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
          {notificacao && (
            <IonRow className='custom-row26'>
              <IonLabel>
                <IonItem>
                  <IonCol>
                    <IonItem className='mensagem'><h2>{notificacao.mensagem}</h2></IonItem>
                    {/* Mostra o status do pedido apenas se o tipo de notificação for 'emprestimo' ou 'fundos' */}
                    {(notificacao.tipo_notificacao === 'emprestimo' || notificacao.tipo_notificacao === 'fundos') && (
                      <p>Status: {statusPedido}</p>
                    )}
                    {(notificacao.tipo_notificacao === 'bloqueio') && (
                      (notificacao.acao_tomada === 'aceito') ? (
                        <p>Status: Multa Paga</p>
                      ) : (
                        <p>Status: {notificacao.acao_tomada}</p>
                      )
                    )}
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
                          <h3>Quantidade: <IonText style={{ color: '#6d6d6d' }}> {notificacao.dados.quantidade}</IonText></h3>
                          <h3>Data de entrega: <IonText style={{ color: '#6d6d6d' }}> {new Date(notificacao.dados.dataFormatada).toLocaleDateString('pt-BR')}</IonText></h3>
                        </IonCol>
                      </IonItem>
                    </IonCol>
                  </IonRow>
                )}
                {usuarioTipo === 'admin' && statusPedido === 'pendente' && (
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'center' }}>
                    <IonButton
                      expand="full"
                      className="custom-button-final"
                      onClick={() => handleAceitar(notificacao)}
                    >
                      Aceitar
                    </IonButton>
                    <IonButton
                      expand="full"
                      className="custom-button-final"
                      onClick={() => handleRecusar(notificacao)}
                    >
                      Recusar
                    </IonButton>
                  </div>
                )}
                {usuarioTipo === 'aluno' && statusPedido === 'pendente' && (
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'center' }}>
                    <IonButton
                      expand="full"
                      className="custom-button-final"
                      onClick={() => handleCancelar(notificacao)}
                    >
                      Cancelar
                    </IonButton>
                  </div>
                )}
                {usuarioTipo === 'aluno' && !multaStatus && statusPedido === 'pendente' && (
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'center' }}>
                    <IonButton
                      expand="full"
                      className="custom-button-final"
                      onClick={() => handlePagar(notificacao)}
                    >
                      Pagar
                    </IonButton>
                  </div>
                )}
              </IonLabel>
            </IonRow>
          )}
        </IonGrid>
      </IonContent>
    </IonSplitPane>
  );
};

export default DetalhesNotificacao;