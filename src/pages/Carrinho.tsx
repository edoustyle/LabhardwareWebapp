import React, { useEffect, useState } from 'react';
import {
  IonSplitPane, IonImg, IonHeader, IonBadge, IonToolbar, IonButtons,
  IonMenuButton, IonTitle, IonContent, IonToast, IonIcon, IonList, IonItem,
  IonLabel, IonButton, IonInput, IonRow, IonCol, IonGrid, IonCard, IonSpinner
} from '@ionic/react';
import axios from 'axios';
import { useHistory } from 'react-router-dom';
import { walletOutline, alertCircleOutline, closeOutline, trashOutline } from 'ionicons/icons';
import Menu from '../components/Menu';
import './Carrinho.css';
import LogoutButton from '../components/LogoutButton';
import BlockedStatus from '../components/BlockedStatus';
import NotificationIcon from '../components/NotificationIcon';
import TaxaStatus from '../components/TaxaStatus';

interface CarrinhoItem {
  carrinho_id: number;
  nome_ferramenta: string;
  preco_ferramenta: number;
  ferramenta_id: number;
  quantidade: number;
  foto: string;
}
interface SaldoIconProps {
  onCompraFinalizada?: () => void; // Função de callback para notificar que uma compra foi finalizada
}
const SaldoIcon: React.FC<SaldoIconProps> = ({ onCompraFinalizada }) => {
  const history = useHistory();
  const [saldo, setSaldo] = useState<number | null>(null);
  const [usuarioId, setUsuarioId] = useState<number | null>(null);

  // Função para buscar o saldo do usuário
  const fetchSaldo = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const response = await axios.get("/api/user", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const userId = response.data.id;
      setUsuarioId(userId);

      if (userId) {
        const saldoResponse = await axios.get(`/api/user/saldo/${userId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const saldoNumber = parseFloat(saldoResponse.data.saldo);
        setSaldo(isNaN(saldoNumber) ? 0 : saldoNumber);
      }
    } catch (error) {
      console.error("Erro ao buscar informações do usuário:", error);
      setSaldo(0);
    }
  };

  // Busca o saldo quando o componente é montado
  useEffect(() => {
    fetchSaldo();
  }, []);

  // Atualiza o saldo quando a prop onCompraFinalizada é alterada
  useEffect(() => {
    if (onCompraFinalizada) {
      fetchSaldo(); // Busca o saldo novamente
    }
  }, [onCompraFinalizada]);

  return (
    <div onClick={() => history.push("/perfil")} style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
      <IonIcon icon={walletOutline} size="large" color="primary" />
      {saldo !== null && (
        <IonBadge color="success" style={{ marginLeft: '8px' }}>
          R$ {saldo.toFixed(2)}
        </IonBadge>
      )}
    </div>
  );
};

const Carrinho: React.FC = () => {
  const [carrinho, setCarrinho] = useState<CarrinhoItem[]>([]);
  const [precoTotal, setPrecoTotal] = useState<number>(0);
  const token = localStorage.getItem('token');
  const history = useHistory();
  const [saldo, setSaldo] = useState<number | null>(null);
  const [quantidadeDisponivel, setQuantidadeDisponivel] = useState<{ [key: number]: number }>({});
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [compraFinalizada, setCompraFinalizada] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Carregar itens do carrinho quando a página for carregada
  const carregarCarrinho = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get('/api/user', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const usuarioId = response.data.id;
      const resposta = await axios.get(`/api/carrinho/${usuarioId}`);
      setCarrinho(resposta.data);

      // Busca a quantidade disponível de cada ferramenta
      const quantidades: { [key: number]: number } = {};
      for (const item of resposta.data) {
        const ferramentaResponse = await axios.get(`/api/ferramenta/${item.ferramenta_id}`);
        quantidades[item.ferramenta_id] = ferramentaResponse.data.quantidade_total;
      }
      setQuantidadeDisponivel(quantidades);
    } catch (error) {
      console.error("Erro ao carregar carrinho", error);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    carregarCarrinho();
  }, []);

  // Carregar saldo do usuário
  useEffect(() => {
    const carregarSaldo = async () => {
      try {
        const response = await axios.get('/api/user', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const usuarioId = response.data.id;
        const saldoResponse = await axios.get(`/api/user/saldo/${usuarioId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const saldoNumber = parseFloat(saldoResponse.data.saldo);
        setSaldo(isNaN(saldoNumber) ? 0 : saldoNumber);
      } catch (error) {
        console.error('Erro ao carregar saldo', error);
        setSaldo(0);
      }
    };
    carregarSaldo();
  }, []);

  //Calcular o preço total 
  useEffect(() => {
    const calcularPrecoTotal = () => {
      const total = carrinho.reduce((acc, item) => acc + item.preco_ferramenta * item.quantidade, 0);
      setPrecoTotal(total);
    };
    calcularPrecoTotal();
  }, [carrinho]);

  const removerItem = async (id: number) => {
    try {
      await axios.delete(`/api/carrinho/remover/${id}`);
      setCarrinho((prevCarrinho) => prevCarrinho.filter(item => item.carrinho_id !== id));
    } catch (error) {
      console.error("Erro ao remover item", error);
    }
  };

  const atualizarQuantidade = async (id: number, quantidade: number) => {
    if (quantidade < 1) return; // Garante que a quantidade não seja menor que 1

    try {
      await axios.put(`/api/carrinho/quantidade/${id}`, { id, quantidade });
      setCarrinho((prevCarrinho) =>
        prevCarrinho.map(item =>
          item.carrinho_id === id ? { ...item, quantidade } : item
        )
      );
    } catch (error) {
      console.error("Erro ao atualizar quantidade", error);
    }
  };

  // Finalizar compra
  const finalizarCompra = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Você precisa estar logado para finalizar a compra.");
      return;
    }

    if (precoTotal <= 0) {
      alert("Seu carrinho está vazio.");
      return;
    }

    if (saldo === null || saldo < precoTotal) {
      alert("Saldo insuficiente para finalizar a compra.");
      return;
    }

    const confirmacao = window.confirm(`Deseja finalizar a compra no valor de R$ ${precoTotal.toFixed(2)}?`);
    if (!confirmacao) return;

    try {
      const response = await axios.get("/api/user", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const userId = response.data.id;
      const response2 = await axios.post(
        `/api/comprar/${userId}`,
        { total: precoTotal, carrinho },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Atualiza o saldo visualmente
      const novoSaldo = response2.data.novoSaldo;
      setSaldo(novoSaldo);

      // Limpa o carrinho
      setCarrinho([]);

      // Exibe o alerta de sucesso
      setShowSuccessToast(true);

      // Notifica o SaldoIcon que uma compra foi finalizada
      setCompraFinalizada((prev) => !prev);
    } catch (error) {
      console.error("Erro ao finalizar a compra:", error);
      alert("Erro ao finalizar a compra. Tente novamente mais tarde.");
    }
  };

  return (
    <IonSplitPane contentId="main">
      <Menu />
      <IonContent className='carrinho-content'>
        <IonToast
          isOpen={showSuccessToast}
          onDidDismiss={() => setShowSuccessToast(false)}
          message="Compra realizada com sucesso!"
          duration={2000}
          color="success"
          position="bottom"
        />
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            {/* Container scrollável para os botões */}
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
                <IonTitle className="welcome-title">Carrinho</IonTitle>
                <IonButtons slot="end" className="scrollable-buttons">
                  <BlockedStatus />
                  <TaxaStatus />
                  <NotificationIcon />
                  <SaldoIcon onCompraFinalizada={() => { }} />
                  <LogoutButton />
                </IonButtons>
              </div>
            </div>
          </IonToolbar>
        </IonHeader>
        <IonCard>
          <IonRow style={{ alignItems: 'center', justifyContent: 'center' }}>
            {(loading || !carrinho) && (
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
                    onClick={finalizarCompra}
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
            {!loading && !error && carrinho && carrinho.length === 0 && (
              <div className="empty-state">
                <IonIcon icon={alertCircleOutline} size="large" />
                <p>Carrinho Vazio.</p>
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
          <IonList className="carrinho-list">
            {carrinho.map((item) => (
              <IonItem key={item.carrinho_id} className="cart-item">
                {/* Conteúdo do item - agora dentro de um card */}
                <div className="cart-item-content">
                  <IonImg
                    src={item.foto}
                    className="cart-item-image"
                    alt={item.nome_ferramenta}
                  />

                  <div className="cart-item-info">
                    <h2>{item.nome_ferramenta}</h2>
                    <p>Preço unitário: <strong>R$ {item.preco_ferramenta}</strong></p>
                    <p>Total: <strong>R$ {(item.preco_ferramenta * item.quantidade).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}</strong></p>
                  </div>
                </div>

                <div className="cart-item-actions">
                  <IonButton
                    fill="clear"
                    onClick={() => {
                      setCarrinho((prevCarrinho) =>
                        prevCarrinho.map((it) =>
                          it.carrinho_id === item.carrinho_id ? {
                            ...it,
                            quantidade: 1, // Valor mínimo
                            total: parseFloat((1 * it.preco_ferramenta).toFixed(2))
                          } : it
                        )
                      );
                      atualizarQuantidade(item.carrinho_id, 1);
                    }}
                    style={{ marginLeft: '-8px', marginRight:'-24px' }}
                  >
                    <IonIcon icon={closeOutline} />
                  </IonButton>
                  <IonInput
                    type="number"
                    value={item.quantidade}
                    className="quantity-input"
                    onIonChange={(e) => {
                      const novaQuantidade = Number(e.detail.value);
                      const maxQuantidade = quantidadeDisponivel[item.ferramenta_id] || 0;

                      if (isNaN(novaQuantidade)) return;

                      const quantidadeFinal = Math.min(Math.max(novaQuantidade, 1), maxQuantidade);

                      setCarrinho((prevCarrinho) =>
                        prevCarrinho.map((it) =>
                          it.carrinho_id === item.carrinho_id ? {
                            ...it,
                            quantidade: quantidadeFinal,
                            // Corrige o problema de precisão e formata
                            total: parseFloat((quantidadeFinal * it.preco_ferramenta).toFixed(2))
                          } : it
                        )
                      );
                      atualizarQuantidade(item.carrinho_id, quantidadeFinal);
                    }}
                    min={1}
                    max={quantidadeDisponivel[item.ferramenta_id] || 99}
                  />
                  <IonButton
                    fill="clear"
                    color="danger"
                    onClick={() => removerItem(item.carrinho_id)}
                  >
                    <IonIcon icon={trashOutline} slot="icon-only" />
                  </IonButton>
                </div>
              </IonItem>
            ))}

            {carrinho.length > 0 && (
              <IonItem className="summary-item">
                <IonLabel>Total: R$ {precoTotal.toFixed(2)}</IonLabel>
                <IonButton
                  slot="end"
                  color="primary"
                  onClick={finalizarCompra}
                  className='custom-button-final'
                  style={{ marginTop: '-5px' }}
                >
                  Finalizar Compra
                </IonButton>
              </IonItem>
            )}
          </IonList>
        </IonCard>
      </IonContent>
    </IonSplitPane>
  );
};

export default Carrinho;