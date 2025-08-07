// Основные типы для системы управления столиками ресторана

export type TableStatus = 'available' | 'occupied' | 'reserved';

export interface Table {
  id: string;
  number: number;
  capacity: number;
  status: TableStatus;
  position?: {
    x: number;
    y: number;
  };
}

export interface Reservation {
  id: string;
  guestName: string;
  guestPhone: string;
  partySize: number;
  reservationTime: Date;
  specialRequests?: string;
  tableId?: string;
  status: 'confirmed' | 'seated' | 'cancelled' | 'completed';
  createdAt: Date;
}



export interface Analytics {
  dailyCovers: number;
  averageDiningTime: number; // в минутах
  totalTables: number;
  occupiedTables: number;
  reservedTables: number;
  reservationsToday: number;
  walkInsToday: number;
  peakHour: string; // самый загруженный час (например, "19:00")
  peakHourReservations: number; // количество бронирований в пиковый час
  hourlyDistribution: { hour: string; count: number }[]; // распределение по часам
}
