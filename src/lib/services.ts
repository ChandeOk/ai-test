import { supabase } from './supabase';
import { Table, Reservation, TableStatus } from '@/types';

// Функции для работы с столиками
export class TablesService {
  static async getAll(): Promise<Table[]> {
    const { data, error } = await supabase
      .from('tables')
      .select('*')
      .order('number');

    if (error) {
      console.error('Error fetching tables:', error);
      throw error;
    }

    return data.map(table => ({
      id: table.id,
      number: table.number,
      capacity: table.capacity,
      status: table.status as TableStatus,
      position: table.position_x && table.position_y 
        ? { x: table.position_x, y: table.position_y }
        : undefined,
    }));
  }

  static async updateStatus(id: string, status: TableStatus): Promise<Table> {
    const { data, error } = await supabase
      .from('tables')
      .update({ 
        status,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating table status:', error);
      throw error;
    }

    return {
      id: data.id,
      number: data.number,
      capacity: data.capacity,
      status: data.status as TableStatus,
      position: data.position_x && data.position_y 
        ? { x: data.position_x, y: data.position_y }
        : undefined,
    };
  }

  static subscribe(callback: (tables: Table[]) => void) {
    const subscription = supabase
      .channel('tables-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tables',
        },
        async () => {
          // При любом изменении загружаем все столики заново
          try {
            const tables = await this.getAll();
            callback(tables);
          } catch (error) {
            console.error('Error reloading tables:', error);
          }
        }
      )
      .subscribe();

    return subscription;
  }
}

// Функции для работы с бронированиями
export class ReservationsService {
  static async getAll(): Promise<Reservation[]> {
    const { data, error } = await supabase
      .from('reservations')
      .select('*')
      .order('reservation_time', { ascending: true });

    if (error) {
      console.error('Error fetching reservations:', error);
      throw error;
    }

    return data.map(reservation => ({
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
  }

  static async create(reservation: Omit<Reservation, 'id' | 'createdAt'>): Promise<Reservation> {
    const { data, error } = await supabase
      .from('reservations')
      .insert({
        guest_name: reservation.guestName,
        guest_phone: reservation.guestPhone,
        party_size: reservation.partySize,
        reservation_time: reservation.reservationTime.toISOString(),
        special_requests: reservation.specialRequests || null,
        table_id: reservation.tableId || null,
        status: reservation.status,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating reservation:', error);
      throw error;
    }

    return {
      id: data.id,
      guestName: data.guest_name,
      guestPhone: data.guest_phone,
      partySize: data.party_size,
      reservationTime: new Date(data.reservation_time),
      specialRequests: data.special_requests || undefined,
      tableId: data.table_id || undefined,
      status: data.status as Reservation['status'],
      createdAt: new Date(data.created_at),
    };
  }

  static async update(id: string, updates: Partial<Omit<Reservation, 'id' | 'createdAt'>>): Promise<Reservation> {
    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString()
    };

    if (updates.guestName) updateData.guest_name = updates.guestName;
    if (updates.guestPhone) updateData.guest_phone = updates.guestPhone;
    if (updates.partySize) updateData.party_size = updates.partySize;
    if (updates.reservationTime) updateData.reservation_time = updates.reservationTime.toISOString();
    if (updates.specialRequests !== undefined) updateData.special_requests = updates.specialRequests || null;
    if (updates.tableId !== undefined) updateData.table_id = updates.tableId || null;
    if (updates.status) updateData.status = updates.status;

    const { data, error } = await supabase
      .from('reservations')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating reservation:', error);
      throw error;
    }

    return {
      id: data.id,
      guestName: data.guest_name,
      guestPhone: data.guest_phone,
      partySize: data.party_size,
      reservationTime: new Date(data.reservation_time),
      specialRequests: data.special_requests || undefined,
      tableId: data.table_id || undefined,
      status: data.status as Reservation['status'],
      createdAt: new Date(data.created_at),
    };
  }

  static async updateStatus(id: string, status: Reservation['status']): Promise<Reservation> {
    return this.update(id, { status });
  }

  static subscribe(callback: (reservations: Reservation[]) => void) {
    const subscription = supabase
      .channel('reservations-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'reservations',
        },
        async () => {
          // При любом изменении загружаем все бронирования заново
          try {
            const reservations = await this.getAll();
            callback(reservations);
          } catch (error) {
            console.error('Error reloading reservations:', error);
          }
        }
      )
      .subscribe();

    return subscription;
  }
}

// Комбинированные операции
export class RestaurantService {
  // Создание бронирования с автоматическим обновлением статуса столика
  static async createReservationWithTable(
    reservation: Omit<Reservation, 'id' | 'createdAt'>
  ): Promise<Reservation> {
    const newReservation = await ReservationsService.create(reservation);
    
    // Если выбран конкретный столик, обновляем его статус
    if (reservation.tableId) {
      await TablesService.updateStatus(reservation.tableId, 'reserved');
    }
    
    return newReservation;
  }

  // Посадка гостя с обновлением статусов
  static async seatReservation(reservationId: string): Promise<void> {
    // Сначала получаем бронирование
    const reservations = await ReservationsService.getAll();
    const reservation = reservations.find(r => r.id === reservationId);
    
    if (!reservation) {
      throw new Error('Reservation not found');
    }

    // Обновляем статус бронирования
    await ReservationsService.updateStatus(reservationId, 'seated');

    // Если есть столик, обновляем его статус
    if (reservation.tableId) {
      await TablesService.updateStatus(reservation.tableId, 'occupied');
    }
  }

  // Отмена бронирования с освобождением столика
  static async cancelReservation(reservationId: string): Promise<void> {
    // Сначала получаем бронирование
    const reservations = await ReservationsService.getAll();
    const reservation = reservations.find(r => r.id === reservationId);
    
    if (!reservation) {
      throw new Error('Reservation not found');
    }

    // Обновляем статус бронирования
    await ReservationsService.updateStatus(reservationId, 'cancelled');

    // Если есть столик, освобождаем его
    if (reservation.tableId) {
      await TablesService.updateStatus(reservation.tableId, 'available');
    }
  }

  // Посадка гостя без брони (walk-in)
  static async seatWalkIn(tableId: string): Promise<void> {
    await TablesService.updateStatus(tableId, 'occupied');
  }

  // Освобождение столика (возврат бронирования в состояние confirmed)
  static async unseatReservation(reservationId: string): Promise<void> {
    // Сначала получаем бронирование
    const reservations = await ReservationsService.getAll();
    const reservation = reservations.find(r => r.id === reservationId);
    
    if (!reservation) {
      throw new Error('Reservation not found');
    }

    // Обновляем статус бронирования обратно на confirmed
    await ReservationsService.updateStatus(reservationId, 'confirmed');

    // Если есть столик, меняем его статус на reserved
    if (reservation.tableId) {
      await TablesService.updateStatus(reservation.tableId, 'reserved');
    }
  }

  // Освобождение столика с проверкой типа гостя
  static async freeTable(tableId: string): Promise<{
    type: 'reservation' | 'walk-in';
    reservation?: Reservation;
  }> {
    // Сначала проверяем есть ли активное бронирование для этого столика
    const reservations = await ReservationsService.getAll();
    const activeReservation = reservations.find(r => 
      r.tableId === tableId && r.status === 'seated'
    );

    if (activeReservation) {
      // Это гость с бронированием - завершаем обслуживание
      await ReservationsService.updateStatus(activeReservation.id, 'completed');
      await TablesService.updateStatus(tableId, 'available');
      
      return {
        type: 'reservation',
        reservation: activeReservation
      };
    } else {
      // Это walk-in гость - просто освобождаем столик
      await TablesService.updateStatus(tableId, 'available');
      
      return {
        type: 'walk-in'
      };
    }
  }

  // Сброс данных для тестирования (только для разработки)
  static async resetTestData(): Promise<void> {
    // Удаляем все бронирования
    const { error: deleteError } = await supabase
      .from('reservations')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000'); // Удаляем все записи

    if (deleteError) {
      console.error('Error deleting reservations:', deleteError);
      throw deleteError;
    }

    // Сбрасываем все столики в статус available
    const { error: updateError } = await supabase
      .from('tables')
      .update({ status: 'available' })
      .neq('id', '00000000-0000-0000-0000-000000000000'); // Обновляем все записи

    if (updateError) {
      console.error('Error resetting tables:', updateError);
      throw updateError;
    }

    // Добавляем тестовые бронирования заново (10 штук на разные дни)
    const now = new Date();
    const testReservations = [
      // ВЧЕРА (завершенные)
      {
        guest_name: 'Елена Петрова',
        guest_phone: '+7 (999) 111-22-33',
        party_size: 2,
        reservation_time: new Date(now.getTime() - 24 * 60 * 60 * 1000 + 12 * 60 * 60 * 1000).toISOString(), // вчера 12:00
        special_requests: 'Бизнес-ланч',
        status: 'completed'
      },
      {
        guest_name: 'Дмитрий Волков',
        guest_phone: '+7 (999) 555-44-33',
        party_size: 4,
        reservation_time: new Date(now.getTime() - 24 * 60 * 60 * 1000 + 19 * 60 * 60 * 1000).toISOString(), // вчера 19:00
        special_requests: 'Корпоративный ужин',
        status: 'completed'
      },
      {
        guest_name: 'Ольга Смирнова',
        guest_phone: '+7 (999) 777-88-99',
        party_size: 3,
        reservation_time: new Date(now.getTime() - 24 * 60 * 60 * 1000 + 20 * 60 * 60 * 1000).toISOString(), // вчера 20:00
        special_requests: 'Не пришли',
        status: 'cancelled'
      },
      
      // СЕГОДНЯ (активные)
      {
        guest_name: 'Анна Иванова',
        guest_phone: '+7 (999) 123-45-67',
        party_size: 4,
        reservation_time: new Date(now.getTime() + 19 * 60 * 60 * 1000).toISOString(), // сегодня 19:00
        special_requests: 'Столик у окна',
        status: 'confirmed'
      },
      {
        guest_name: 'Петр Сидоров',
        guest_phone: '+7 (999) 234-56-78',
        party_size: 2,
        reservation_time: new Date(now.getTime() + 20.5 * 60 * 60 * 1000).toISOString(), // сегодня 20:30
        special_requests: 'День рождения',
        status: 'confirmed'
      },
      {
        guest_name: 'Мария Козлова',
        guest_phone: '+7 (999) 345-67-89',
        party_size: 6,
        reservation_time: new Date(now.getTime() + 18 * 60 * 60 * 1000).toISOString(), // сегодня 18:00
        special_requests: 'Детский стульчик',
        status: 'confirmed'
      },
      {
        guest_name: 'Сергей Кузнецов',
        guest_phone: '+7 (999) 888-99-00',
        party_size: 2,
        reservation_time: new Date(now.getTime() + 12.5 * 60 * 60 * 1000).toISOString(), // сегодня 12:30
        special_requests: 'Деловая встреча',
        status: 'seated'
      },
      
      // ЗАВТРА (будущие)
      {
        guest_name: 'Наталья Белова',
        guest_phone: '+7 (999) 222-33-44',
        party_size: 4,
        reservation_time: new Date(now.getTime() + 24 * 60 * 60 * 1000 + 19 * 60 * 60 * 1000).toISOString(), // завтра 19:00
        special_requests: 'Празднование помолвки',
        status: 'confirmed'
      },
      {
        guest_name: 'Владимир Орлов',
        guest_phone: '+7 (999) 444-55-66',
        party_size: 8,
        reservation_time: new Date(now.getTime() + 24 * 60 * 60 * 1000 + 18 * 60 * 60 * 1000).toISOString(), // завтра 18:00
        special_requests: 'Большая компания, нужен большой стол',
        status: 'confirmed'
      },
      {
        guest_name: 'Ирина Васильева',
        guest_phone: '+7 (999) 777-66-55',
        party_size: 2,
        reservation_time: new Date(now.getTime() + 24 * 60 * 60 * 1000 + 13 * 60 * 60 * 1000).toISOString(), // завтра 13:00
        special_requests: 'Обед с коллегой',
        status: 'confirmed'
      }
    ];

    const { data: insertedReservations, error: insertError } = await supabase
      .from('reservations')
      .insert(testReservations)
      .select();

    if (insertError) {
      console.error('Error inserting test reservations:', insertError);
      throw insertError;
    }

    // Находим seated бронирование и назначаем ему столик
    const seatedReservation = insertedReservations?.find(r => r.status === 'seated');
    if (seatedReservation) {
      // Получаем доступные столики
      const { data: tables } = await supabase
        .from('tables')
        .select('*')
        .eq('status', 'available')
        .gte('capacity', seatedReservation.party_size)
        .order('capacity')
        .limit(1);

      if (tables && tables.length > 0) {
        const selectedTable = tables[0];
        
        // Обновляем бронирование с table_id
        await supabase
          .from('reservations')
          .update({ table_id: selectedTable.id })
          .eq('id', seatedReservation.id);

        // Обновляем статус столика на occupied
        await supabase
          .from('tables')
          .update({ status: 'occupied' })
          .eq('id', selectedTable.id);
      }
    }

    // Назначаем столики для confirmed бронирований
    const confirmedReservations = insertedReservations?.filter(r => r.status === 'confirmed') || [];
    for (const reservation of confirmedReservations) {
      // Получаем доступные столики для каждого бронирования
      const { data: availableTables } = await supabase
        .from('tables')
        .select('*')
        .eq('status', 'available')
        .gte('capacity', reservation.party_size)
        .order('capacity')
        .limit(1);

      if (availableTables && availableTables.length > 0) {
        const selectedTable = availableTables[0];
        
        // Обновляем бронирование с table_id
        await supabase
          .from('reservations')
          .update({ table_id: selectedTable.id })
          .eq('id', reservation.id);

        // Обновляем статус столика на reserved
        await supabase
          .from('tables')
          .update({ status: 'reserved' })
          .eq('id', selectedTable.id);
      }
    }
  }
}
