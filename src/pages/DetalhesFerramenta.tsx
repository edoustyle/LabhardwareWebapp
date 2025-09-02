import { useEffect, useState } from 'react';
import { useHistory, useParams } from 'react-router-dom';
import { IonSplitPane, IonToast, IonBadge, IonIcon, IonGrid, IonText, 
  IonCol, IonRow, IonButtons, IonMenuButton, IonHeader, IonToolbar, IonTitle, 
  IonContent, IonButton, IonLabel, IonItem, IonInput, IonImg, IonSpinner } from '@ionic/react';
import { cartOutline, checkmarkCircleOutline, banOutline, alertCircleOutline } from 'ionicons/icons';
import axios from 'axios';
import Menu from '../components/Menu';
import BlockedStatus from '../components/BlockedStatus';
import SaldoIcon from '../components/SaldoIcon';
import NotificationIcon from '../components/NotificationIcon';
import LogoutButton from '../components/LogoutButton';
import TaxaStatus from '../components/TaxaStatus';
import './DetalhesFerramenta.css';
import api from '../services/api';
import { Colors } from 'chart.js';

interface CartButtonProps {
  itemAdded?: boolean; // Indica se um item foi adicionado
}

const CartButton : React.FC<CartButtonProps> = ({ itemAdded }) => {
  const history = useHistory();
  const [itemCount, setItemCount] = useState(0);

  useEffect(() => {
    const fetchUserId = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      try {
        const response = await axios.get("/api/user", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const userId = response.data.id;

        if (userId) {
          const cartResponse = await axios.get(`/api/carrinho/qtd-itens/${userId}`);
          //console.log(cartResponse);
          setItemCount(cartResponse.data.qtd_itens || 0);
        }
      } catch (error) {
        console.error("Erro ao buscar informações do usuário:", error);
      }
    };

    fetchUserId();
  }, []);

  // Se a prop onItemAdded for fornecida, incrementa o itemCount
  useEffect(() => {
    if (itemAdded) {
      setItemCount((prevCount) => prevCount + 1);
    }
  }, [itemAdded]);

  return (
    <IonButton onClick={() => history.push("/carrinho")} fill="clear">
      <IonIcon icon={cartOutline} size="large" color="primary" />
      {itemCount > 0 && <IonBadge color="danger" className="cart-badge">{itemCount}</IonBadge>}
    </IonButton>
  );
};

const DetalhesFerramenta: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [ferramenta, setFerramenta] = useState<any>(null);
  const [opcaoCompra, setOpcaoCompra] = useState<'Comprar' | 'Emprestar' | ''>('');
  const [cartItems, setCartItems] = useState<any>([]);
  const [precoTotal, setPrecoTotal] = useState<number>(0);
  const [quantidade, setQuantidade] = useState<number>(1); // Para controlar a quantidade do item a ser adicionado
  const token = localStorage.getItem('token');
  const [showToast, setShowToast] = useState(false);
  const [itemAdded, setItemAdded] = useState(false); // Estado para notificar o CartButton
  const [isBlocked, setIsBlocked] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [taxaStatus, setTaxaStatus] = useState({
      taxaPaga: false, // Indica se a taxa está paga
      diasRestantes: 0, // Quantidade de dias restantes
    });
  const history = useHistory();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDetalhes = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`/api/ferramenta/${id}`);
      setFerramenta(response.data);
    } catch (error) {
      console.error('Erro ao buscar detalhes da ferramenta:', error);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchDetalhes();
  }, [id]);

  const fetchBlockedStatus = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token');
      if (!token) return;

      // Busca o ID do usuário
      const response = await axios.get('/api/user', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const userId = response.data.id;

      if (userId) {
        // Verifica o status de bloqueio
        const bloqueioResponse = await axios.get(`/api/usuario/${userId}/status-bloqueio`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setIsBlocked(bloqueioResponse.data.bloqueado);

        // Verifica o status da taxa
        const taxaResponse = await axios.get(`/api/taxa-status/${userId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setTaxaStatus(taxaResponse.data);
      }
    } catch (error) {
      console.error('Erro ao verificar status de bloqueio:', error);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchBlockedStatus();
  }, []);

  // Função para calcular o preço total
  const calcularPrecoTotal = (carrinho: any[]) => {
    const total = carrinho.reduce((acc, item) => acc + item.preco * item.quantidade, 0);
    setPrecoTotal(total);
  };

  // Função para adicionar item ao carrinho
  const adicionarAoCarrinho = async () => {
    try {
        const response = await axios.get('/api/user', {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        const usuarioId = response.data.id;
        console.log(usuarioId);
        console.log(ferramenta.id_ferramenta);
        const resposta = await axios.post('/api/addcarrinho', {
        usuario_id: usuarioId,
        ferramenta_id: ferramenta.id_ferramenta,
        quantidade: quantidade,
      });

      // Atualizar o carrinho com o novo item
      const novoItem = {
        id: resposta.data.id,
        nome: ferramenta.nome,
        preco: ferramenta.preco,
        quantidade,
      };
      setCartItems([...cartItems, novoItem]);
      calcularPrecoTotal([...cartItems, novoItem]);
      
      console.log('Item adicionado ao carrinho com sucesso!');
      // Exibir o IonAlert de sucesso
      setShowToast(true);

      // Notificar o CartButton que um item foi adicionado
      setItemAdded((prev) => !prev); // Alternar o estado para disparar o useEffect no CartButto

    } catch (error) {
      console.error("Erro ao adicionar item ao carrinho", error);
    }
  };

  return (
    <IonSplitPane contentId="main">
      <Menu/>
      <IonContent className="detalhes-ferramenta-content">
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            {/* Container scrollável para os botões */}
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
              <IonTitle className="welcome-title">Detalhes do Item</IonTitle>
                <IonButtons slot="end" className="scrollable-buttons">
                  <BlockedStatus/>
                  <TaxaStatus/>
                  <NotificationIcon/>
                  <SaldoIcon/>
                  <CartButton itemAdded={itemAdded}/>
                  <LogoutButton />
                </IonButtons>
              </div>
            </div>
          </IonToolbar>
          <IonToast
            isOpen={showToast}
            onDidDismiss={() => setShowToast(false)}
            header={'Sucesso'}
            message={'Item adicionado ao carrinho com sucesso!'}
            buttons={['OK']}
            duration={2000} // Tempo em milissegundos para o toast aparecer
            color="success" // Definindo a cor para verde (sucesso)
            position="bottom" // Posição na tela (embaixo)
            icon={checkmarkCircleOutline} // Ícone (opcional)
          />
        </IonHeader>
        <IonRow style={{alignItems: 'center', justifyContent: 'center'}}>
          {(loading || !ferramenta) && (
            <div className="loading-overlay">
              <div className="loading-content">
                <IonSpinner name="crescent" />
                <p>Carregando detalhes...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="error-overlay">
              <div className="error-content">
                <p>{error}</p>
                <IonButton 
                  onClick={fetchDetalhes}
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
          {!loading && !error && ferramenta && ferramenta.lenght === 0 && (
            <div className="empty-state">
              <IonIcon icon={alertCircleOutline} size="large" />
              <p>Detalhes não encontrados.</p>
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
        <IonGrid className="custom-grid23">
          {ferramenta && (
          <IonRow className="custom-row23">
            {/* Imagem à esquerda no desktop e acima no mobile */}
            <IonCol sizeMd="4" sizeXs="12" className="image-col">
              <div className="image-container23">
                <IonImg src={ferramenta.foto} className="image-preview" />
              </div>
            </IonCol>
            {/* Conteúdo à direita no desktop e abaixo no mobile */}
            <IonCol sizeMd="8" sizeXs="12" className="content-col">
              <IonItem>
                <IonLabel><h2>{ferramenta.nome}</h2></IonLabel>
              </IonItem>
              <IonItem>
                <IonLabel >Descrição: <IonText style={{color:'grey', fontSize:'16px', fontWeight:'normal'}}>{ferramenta.descricao}</IonText></IonLabel>
              </IonItem>
              <IonItem>
                <IonLabel >Condições de Uso: <IonText style={{color:'grey',fontSize:'16px', fontWeight:'normal'}}> {ferramenta.condicoes_uso} </IonText> </IonLabel>
              </IonItem>
              <IonItem>
                <IonLabel style={{ whiteSpace: 'pre-line'}}>
                  Especificações: <IonText style={{color:'grey',fontSize:'15px', fontWeight:'normal'}}> {"\n" + "\n" + ferramenta.especificacoes}</IonText>
                </IonLabel>
              </IonItem>
              {ferramenta.estado !== 'danificado' || ferramenta.estado !== 'indisponivel' && (
                <IonItem>
                  <IonLabel>Estado:
                    <IonText
                      color={
                        ferramenta.estado === 'bom' ? 'success' : 
                        ferramenta.estado === 'regular' ? 'warning' : 
                        'danger'
                      } 
                      style={{ marginLeft: '5px', fontWeight: 'bold' }}
                    >
                    {ferramenta.estado === 'bom' && 'Em bom estado'}
                    {ferramenta.estado === 'regular' && 'Regular'}
                    </IonText>
                  </IonLabel>
                </IonItem>
              )}
              {ferramenta.finalidade === 'Venda' && (
                <IonItem>
                  <IonLabel>Preço: R$ {ferramenta.preco}</IonLabel>
                </IonItem>
              )}
              {ferramenta.quantidade_total === 0 || ferramenta.estado === 'indisponivel' ? (
                <IonItem>
                  <IonText color="danger" className='sem-stock'>
                    Produto Indisponível
                  </IonText>
                </IonItem>
              ) : (
                <>
                  {ferramenta.finalidade === 'Empréstimo' && (
                  <IonItem>
                    <IonLabel style={{fontSize:'bold'}}>Quantidade:</IonLabel>
                    <IonInput
                      style={{ color:'grey' }}
                      type="number"
                      min="1"
                      max={Math.min(ferramenta.qtd_max_emprestimo, ferramenta.quantidade_total)}
                      value={quantidade}
                      onIonChange={(e) => {
                        let novaQuantidade = Number(e.detail.value);

                        // Se não for um número válido, define como 1
                        if (isNaN(novaQuantidade)) {
                          novaQuantidade = 1;
                        }

                        // Define o máximo permitido com base na menor quantidade entre qtd_max_emprestimo e quantidade_total
                        const maxPermitido = Math.min(ferramenta.qtd_max_emprestimo, ferramenta.quantidade_total);
                        
                        // Garante que o valor esteja dentro dos limites
                        novaQuantidade = Math.min(Math.max(novaQuantidade, 1), maxPermitido);

                        // Atualiza o estado
                        setQuantidade(novaQuantidade);
                      }}
                      onIonBlur={() => {
                        // Força a atualização do input quando o usuário sai do campo
                        setQuantidade((prev) => {
                          const maxPermitido = Math.min(ferramenta.qtd_max_emprestimo, ferramenta.quantidade_total);
                          return Math.min(Math.max(prev, 1), maxPermitido);
                        });
                      }}
                    />
                  </IonItem>
                  )}
                  {ferramenta.finalidade === 'Venda' ? (
                    <>
                      <IonItem>
                        <IonLabel>Quantidade:</IonLabel>
                        <IonInput
                          type="number"
                          min="1"
                          max={ferramenta.quantidade_total}
                          value={quantidade}
                          onIonChange={(e) => {
                            let novaQuantidade = Number(e.detail.value);

                            // Se não for um número válido, define como 1
                            if (isNaN(novaQuantidade)) {
                              novaQuantidade = 1;
                            }

                            // Define o máximo permitido com base na menor quantidade entre qtd_max_emprestimo e quantidade_total
                            const maxPermitido = ferramenta.quantidade_total;
                            
                            // Garante que o valor esteja dentro dos limites
                            novaQuantidade = Math.min(Math.max(novaQuantidade, 1), maxPermitido);

                            // Atualiza o estado
                            setQuantidade(novaQuantidade);
                          }}
                          onIonBlur={() => {
                            // Força a atualização do input quando o usuário sai do campo
                            setQuantidade((prev) => {
                              const maxPermitido = ferramenta.quantidade_total;
                              return Math.min(Math.max(prev, 1), maxPermitido);
                            });
                          }}
                        />
                      </IonItem>

                      <IonButton
                        expand="full"
                        className="custom-button-final2"
                        onClick={adicionarAoCarrinho}
                      >
                        Adicionar ao Carrinho
                      </IonButton>
                    </>
                  ) : (
                    <>
                      {(isBlocked || taxaStatus.diasRestantes <= 0 ) ? (
                        <div style={{ color: 'red', display: 'flex', alignItems: 'center', justifyContent: 'center', 
                          background:'#1e1e1e', marginTop:'4px', width:'200px', height:'30px', marginLeft: 'auto', marginRight: 'auto' }}>
                          <IonIcon icon={banOutline} size="small" color="red" style={{marginTop: '-2px'}} />
                          <span style={{ marginLeft: '5px', marginRight: '5px', marginTop: '0px' }}>Função Bloqueada</span>
                          <IonIcon icon={banOutline} size="small" color="red" style={{marginTop: '0px'}}/>
                        </div>
                        
                      ) : (
                        <IonButton
                          expand="full"
                          className="custom-button-final2"
                          onClick={() => history.push(`/emprestar/${ferramenta.id_ferramenta}?quantidade=${quantidade}`)}
                        >
                          Solicitar Empréstimo
                        </IonButton>
                      )}
                    </>
                  )}
                </>
              )}
            </IonCol>
          </IonRow>
          )}
        </IonGrid>
      </IonContent>
    </IonSplitPane>
  );
};

export default DetalhesFerramenta;