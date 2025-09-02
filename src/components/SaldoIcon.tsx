import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { IonIcon, IonBadge } from '@ionic/react';
import { walletOutline } from 'ionicons/icons'; // Ícone de bloqueio
import { useHistory } from 'react-router';

const SaldoIcon = () => {
    const history = useHistory();
    const [saldo, setSaldo] = useState<number | null>(null);
    const [usuarioId, setUsuarioId] = useState<number | null>(null);
  
    useEffect(() => {
      const fetchUserIdAndSaldo = async () => {
        const token = localStorage.getItem("token");
        if (!token) return;
  
        try {
          // Busca o ID do usuário
          const response = await axios.get("/api/user", {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
  
          const userId = response.data.id;
          setUsuarioId(userId);
  
          if (userId) {
            // Busca o saldo do usuário
            const saldoResponse = await axios.get(`/api/user/saldo/${userId}`, {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            });
  
            // Converte o saldo (que pode ser uma string como '0.00') para número
            const saldoString = saldoResponse.data.saldo;
            const saldoNumber = parseFloat(saldoString);
  
            if (!isNaN(saldoNumber)) {
              setSaldo(saldoNumber);
            } else {
              console.error('Saldo inválido:', saldoString);
              setSaldo(0); // Define um valor padrão
            }
          }
        } catch (error) {
          console.error("Erro ao buscar informações do usuário:", error);
          setSaldo(0); // Define um valor padrão em caso de erro
        }
      };
  
      fetchUserIdAndSaldo();
    }, []);
  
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

export default SaldoIcon;