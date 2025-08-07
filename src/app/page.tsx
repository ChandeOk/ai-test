'use client';

import { useState, useEffect } from 'react';
import { Table } from '@/types';
import { TablesService, RestaurantService } from '@/lib/services';
import FloorPlan from '@/components/FloorPlan';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Calendar, BarChart3 } from 'lucide-react';

export default function Home() {
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [showSeatModal, setShowSeatModal] = useState(false);
  const [showFreeModal, setShowFreeModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Загрузка данных из Supabase при монтировании компонента
  useEffect(() => {
    let subscription: ReturnType<typeof TablesService.subscribe> | null = null;

    const loadTables = async () => {
      try {
        setLoading(true);
        const data = await TablesService.getAll();
        setTables(data);
        setError(null);
      } catch (err) {
        console.error('Error loading tables:', err);
        setError('Ошибка загрузки данных о столиках');
      } finally {
        setLoading(false);
      }
    };

    const setupRealtimeSubscription = () => {
      subscription = TablesService.subscribe((updatedTables) => {
        setTables(updatedTables);
      });
    };

    // Загружаем данные и настраиваем подписку
    loadTables().then(() => {
      setupRealtimeSubscription();
    });

    // Очистка при размонтировании
    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, []);

  const handleTableClick = (table: Table) => {
    setSelectedTable(table);
    if (table.status === 'available') {
      setShowSeatModal(true);
    } else if (table.status === 'occupied') {
      setShowFreeModal(true);
    }
  };

  const handleSeatWalkIn = async () => {
    if (selectedTable) {
      try {
        await RestaurantService.seatWalkIn(selectedTable.id);
        setShowSeatModal(false);
        setSelectedTable(null);
      } catch (err) {
        console.error('Error seating walk-in:', err);
        setError('Ошибка при посадке гостя');
      }
    }
  };

  const handleFreeTable = async () => {
    if (selectedTable) {
      try {
        const result = await RestaurantService.freeTable(selectedTable.id);
        setShowFreeModal(false);
        setSelectedTable(null);
        setError(null);
        
        // Можно показать уведомление о том, что произошло
        if (result.type === 'reservation' && result.reservation) {
          console.log(`Завершено обслуживание для ${result.reservation.guestName}`);
        } else {
          console.log('Столик освобожден (walk-in гость)');
        }
      } catch (err) {
        console.error('Error freeing table:', err);
        setError('Ошибка при освобождении столика');
      }
    }
  };

  const closeModal = () => {
    setShowSeatModal(false);
    setShowFreeModal(false);
    setSelectedTable(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Навигация */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">
                Система управления столиками
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/reservations">
                <Button variant="default" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Бронирования
                </Button>
              </Link>
              <Link href="/analytics">
                <Button variant="success" className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Аналитика
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Основной контент */}
      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}
        
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-lg text-gray-600">Загрузка данных о столиках...</div>
          </div>
        ) : (
          <FloorPlan 
            tables={tables} 
            onTableClick={handleTableClick}
          />
        )}
      </main>

      {/* Модальное окно для посадки гостя */}
      {showSeatModal && selectedTable && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Посадить гостя за столик {selectedTable.number}
            </h3>
            <p className="text-gray-600 mb-6">
              Столик рассчитан на {selectedTable.capacity} {selectedTable.capacity === 1 ? 'место' : 'мест'}. 
              Подтвердите посадку гостя без брони.
            </p>
            <div className="flex gap-3">
              <Button
                onClick={handleSeatWalkIn}
                variant="default"
                className="flex-1"
              >
                Подтвердить посадку
              </Button>
              <Button
                onClick={closeModal}
                variant="outline"
                className="flex-1"
              >
                Отмена
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно для освобождения столика */}
      {showFreeModal && selectedTable && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Освободить столик {selectedTable.number}
            </h3>
            <p className="text-gray-600 mb-6">
              Столик сейчас занят. Система автоматически определит тип гостя:
            </p>
            <ul className="text-sm text-gray-600 mb-6 space-y-2">
              <li>• <strong>Гость с бронированием</strong> - обслуживание будет завершено</li>
              <li>• <strong>Гость без брони</strong> - столик будет просто освобожден</li>
            </ul>
            <div className="flex gap-3">
              <Button
                onClick={handleFreeTable}
                variant="default"
                className="flex-1"
              >
                Освободить столик
              </Button>
              <Button
                onClick={closeModal}
                variant="outline"
                className="flex-1"
              >
                Отмена
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
