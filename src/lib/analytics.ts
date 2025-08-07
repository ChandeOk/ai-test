import { supabase } from './supabase';
import { Analytics, Table, Reservation } from '@/types';

// Функция для расчета пиковых часов
function calculatePeakHours(reservations: Reservation[]): {
  peakHour: string;
  peakHourReservations: number;
  hourlyDistribution: { hour: string; count: number }[];
} {
  // Создаем объект для подсчета бронирований по часам
  const hourlyCount: { [hour: string]: number } = {};
  
  // Заполняем все часы от 9:00 до 23:00 нулями
  for (let hour = 9; hour <= 23; hour++) {
    const hourStr = `${hour.toString().padStart(2, '0')}:00`;
    hourlyCount[hourStr] = 0;
  }
  
  // Считаем бронирования по часам (только активные: confirmed, seated, completed)
  reservations
    .filter(r => ['confirmed', 'seated', 'completed'].includes(r.status))
    .forEach(reservation => {
      const hour = reservation.reservationTime.getHours();
      const hourStr = `${hour.toString().padStart(2, '0')}:00`;
      
      // Учитываем только рабочие часы ресторана (9:00-23:00)
      if (hour >= 9 && hour <= 23) {
        hourlyCount[hourStr] = (hourlyCount[hourStr] || 0) + 1;
      }
    });
  
  // Находим пиковый час
  let peakHour = '19:00'; // значение по умолчанию
  let peakHourReservations = 0;
  
  Object.entries(hourlyCount).forEach(([hour, count]) => {
    if (count > peakHourReservations) {
      peakHour = hour;
      peakHourReservations = count;
    }
  });
  
  // Формируем массив для распределения по часам
  const hourlyDistribution = Object.entries(hourlyCount)
    .map(([hour, count]) => ({ hour, count }))
    .sort((a, b) => a.hour.localeCompare(b.hour));
  
  return {
    peakHour,
    peakHourReservations,
    hourlyDistribution
  };
}

// Серверная функция для получения аналитики
export async function getAnalytics(): Promise<Analytics> {
  try {
    // Загружаем данные из Supabase
    const [tablesResult, reservationsResult] = await Promise.all([
      supabase.from('tables').select('*').order('number'),
      supabase.from('reservations').select('*').order('reservation_time', { ascending: true })
    ]);

    if (tablesResult.error) {
      console.error('Error fetching tables:', tablesResult.error);
      throw tablesResult.error;
    }

    if (reservationsResult.error) {
      console.error('Error fetching reservations:', reservationsResult.error);
      throw reservationsResult.error;
    }

    const tables = tablesResult.data.map(table => ({
      id: table.id,
      number: table.number,
      capacity: table.capacity,
      status: table.status as Table['status'],
      position: table.position_x && table.position_y 
        ? { x: table.position_x, y: table.position_y }
        : undefined,
    }));

    const reservations = reservationsResult.data.map(reservation => ({
      id: reservation.id,
      guestName: reservation.guest_name,
      guestPhone: reservation.guest_phone,
      partySize: reservation.party_size,
      reservationTime: new Date(reservation.reservation_time),
      specialRequests: reservation.special_requests || undefined,
      tableId: reservation.table_id || undefined,
      status: reservation.status as Reservation['status'],
      createdAt: new Date(reservation.created_at),
    }));

    // Расчет аналитики на основе реальных данных
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
    
    const reservationsToday = reservations.filter(r => {
      const reservationDate = new Date(r.reservationTime);
      return reservationDate >= startOfDay && reservationDate < endOfDay;
    });

    const completedToday = reservations.filter(r => {
      const reservationDate = new Date(r.reservationTime);
      return reservationDate >= startOfDay && reservationDate < endOfDay && r.status === 'completed';
    });

    const seatedToday = reservations.filter(r => {
      const reservationDate = new Date(r.reservationTime);
      return reservationDate >= startOfDay && reservationDate < endOfDay && r.status === 'seated';
    });

    const totalTables = tables.length;
    const occupiedTables = tables.filter(t => t.status === 'occupied').length;
    const reservedTables = tables.filter(t => t.status === 'reserved').length;

    // Расчет пиковых часов на основе всех бронирований
    const hourlyStats = calculatePeakHours(reservations);
    
    // Улучшенный расчет данных аналитики
    const walkInsCount = Math.max(0, occupiedTables - seatedToday.length);
    
    const analytics: Analytics = {
      // Количество обслуженных гостей = завершенные сегодня + текущие посаженные + walk-in гости
      // Для walk-in используем средний размер группы (2 человека)
      dailyCovers: completedToday.reduce((sum, r) => sum + r.partySize, 0) + 
                   seatedToday.reduce((sum, r) => sum + r.partySize, 0) +
                   (walkInsCount * 2), // walk-in гости, предполагаем средний размер группы 2 человека
      
      // Среднее время обеда (можно будет сделать динамическим в будущем)
      averageDiningTime: 90,
      
      // Статистика столиков
      totalTables: totalTables,
      occupiedTables: occupiedTables,
      reservedTables: reservedTables,
      
      // Статистика бронирований (только на сегодня)
      reservationsToday: reservationsToday.length,
      
      // Walk-in гости = занятые столики, которые не имеют активного бронирования
      walkInsToday: walkInsCount,
      
      // Пиковые часы
      peakHour: hourlyStats.peakHour,
      peakHourReservations: hourlyStats.peakHourReservations,
      hourlyDistribution: hourlyStats.hourlyDistribution,
    };

    return analytics;
  } catch (error) {
    console.error('Error calculating analytics:', error);
    throw error;
  }
}

// Вспомогательные функции для расчетов
export function getOccupancyRate(analytics: Analytics): number {
  return analytics.totalTables > 0 
    ? Math.round((analytics.occupiedTables / analytics.totalTables) * 100)
    : 0;
}

export function getRevenueEstimate(analytics: Analytics): number {
  // Симуляция расчета выручки (средний чек * количество обслуженных)
  const averageCheck = 1500; // средний чек в рублях
  return analytics.dailyCovers * averageCheck;
}
