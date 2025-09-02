import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { IonIcon, IonBadge, IonButton } from '@ionic/react';
import { cartOutline } from 'ionicons/icons'; // Ícone de bloqueio
import { useHistory } from 'react-router';

const CartButton = () => {
    const history = useHistory();
    const [itemCount, setItemCount] = useState(0);
    const [usuarioId, setUsuarioId] = useState<number | null>(null);
  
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
          setUsuarioId(userId);
  
          if (userId) {
            const cartResponse = await axios.get(`/api/carrinho/qtd-itens/${userId}`);
            //console.log(cartResponse);
            setItemCount(cartResponse.data.qtd_itens || 0);
          }
        } catch (error) {
          //console.error("Erro ao buscar informações do usuário:", error);
        }
      };
  
      fetchUserId();
    }, []);
  
    return (
      <IonButton onClick={() => history.push("/carrinho")} fill="clear">
        <IonIcon icon={cartOutline} size="large" color="primary" />
        {itemCount > 0 && <IonBadge color="danger" className="cart-badge">{itemCount}</IonBadge>}
      </IonButton>
    );
};

export default CartButton;