import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { IonIcon, IonBadge, IonButton } from '@ionic/react';
import { notificationsOutline } from 'ionicons/icons'; // Ícone de bloqueio
import { useHistory } from 'react-router';

const NotificationIcon = () => {
    const history = useHistory();
    const [notificationCount, setNotificationCount] = useState(0);
    const [usuarioId, setUsuarioId] = useState<number | null>(null);
  
    useEffect(() => {
      const fetchUserIdAndNotifications = async () => {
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
          setUsuarioId(userId);
  
          if (userId) {
            // Busca o número de notificações não lidas
            const notificationsResponse = await axios.get(`/api/notificacoes/nao-lidas/${userId}`, {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            });
  
            const count = notificationsResponse.data.count || 0;
            setNotificationCount(count);
          }
        } catch (error) {
          console.error('Erro ao buscar informações do usuário ou notificações:', error);
        }
      };
  
      fetchUserIdAndNotifications();
    }, []);
  
    return (
      <IonButton onClick={() => history.push('/notificacoes')} fill="clear">
        <IonIcon icon={notificationsOutline} size="large" color="primary" />
        {notificationCount > 0 && (
          <IonBadge color="danger" className="notification-badge">
            {notificationCount}
          </IonBadge>
        )}
      </IonButton>
    );
};

export default NotificationIcon;