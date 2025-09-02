import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { IonIcon, IonBadge } from '@ionic/react';
import { banOutline } from 'ionicons/icons'; // Ícone de bloqueio

const BlockedStatus = () => {
  const [isBlocked, setIsBlocked] = useState(false);

  useEffect(() => {
    const fetchBlockedStatus = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;

      try {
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
        }
      } catch (error) {
        console.error('Erro ao verificar status de bloqueio:', error);
      }
    };

    fetchBlockedStatus();
  }, []);

  // Se não estiver bloqueado, não renderiza nada
  if (!isBlocked) {
    return null;
  }

  return (
    <>
      {isBlocked && (
        <div style={{ color: 'red', display: 'flex', alignItems: 'center' }}>
          <IonIcon icon={banOutline} size="large" color="red" />
          <span style={{ marginLeft: '5px', marginRight:'5px' }}>BLOCKED</span>
        </div>
      )}
    </>
  );
};

export default BlockedStatus;