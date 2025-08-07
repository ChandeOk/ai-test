'use client';

import { useState, useEffect } from 'react';
import { Reservation, Table } from '@/types';
import { ReservationsService, TablesService, RestaurantService } from '@/lib/services';
import ReservationForm from '@/components/ReservationForm';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';
import { Plus, ArrowLeft, BarChart3, Users, Phone, Clock, MessageSquare, Edit, Trash2, UserCheck, Calendar, UserMinus, RotateCcw, ChevronDown, ChevronUp, History } from 'lucide-react';

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingReservation, setEditingReservation] = useState<Reservation | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPreviousReservations, setShowPreviousReservations] = useState(false);

  // Загрузка данных из Supabase при монтировании компонента
  useEffect(() => {
    let reservationsSubscription: ReturnType<typeof ReservationsService.subscribe> | null = null;
    let tablesSubscription: ReturnType<typeof TablesService.subscribe> | null = null;

    const loadData = async () => {
      try {
        setLoading(true);
        const [reservationsData, tablesData] = await Promise.all([
          ReservationsService.getAll(),
          TablesService.getAll()
        ]);
        setReservations(reservationsData);
        setTables(tablesData);
        setError(null);
      } catch (err) {
        console.error('Error loading data:', err);
        setError('Ошибка загрузки данных');
      } finally {
        setLoading(false);
      }
    };

    const setupRealtimeSubscriptions = () => {
      reservationsSubscription = ReservationsService.subscribe((updatedReservations) => {
        setReservations(updatedReservations);
      });

      tablesSubscription = TablesService.subscribe((updatedTables) => {
        setTables(updatedTables);
      });
    };

    // Загружаем данные и настраиваем подписки
    loadData().then(() => {
      setupRealtimeSubscriptions();
    });

    // Очистка при размонтировании
    return () => {
      if (reservationsSubscription) {
        reservationsSubscription.unsubscribe();
      }
      if (tablesSubscription) {
        tablesSubscription.unsubscribe();
      }
    };
  }, []);

  const handleCreateReservation = async (newReservation: Omit<Reservation, 'id' | 'createdAt'>) => {
    try {
      await RestaurantService.createReservationWithTable(newReservation);
      setShowForm(false);
      setEditingReservation(undefined);
      setError(null);
    } catch (err) {
      console.error('Error creating reservation:', err);
      setError('Ошибка при создании бронирования');
    }
  };

  const handleEditReservation = async (updatedReservation: Omit<Reservation, 'id' | 'createdAt'>) => {
    if (!editingReservation) return;

    try {
      // Если изменился столик, нужно обработать это особым образом
      if (editingReservation.tableId !== updatedReservation.tableId) {
        // Освобождаем старый столик
        if (editingReservation.tableId) {
          await TablesService.updateStatus(editingReservation.tableId, 'available');
        }
        
        // Резервируем новый столик
        if (updatedReservation.tableId) {
          await TablesService.updateStatus(updatedReservation.tableId, 'reserved');
        }
      }

      // Обновляем бронирование
      await ReservationsService.update(editingReservation.id, updatedReservation);
      
      setShowForm(false);
      setEditingReservation(undefined);
      setError(null);
    } catch (err) {
      console.error('Error updating reservation:', err);
      setError('Ошибка при обновлении бронирования');
    }
  };

  const handleCancelReservation = async (reservationId: string) => {
    try {
      await RestaurantService.cancelReservation(reservationId);
      setError(null);
    } catch (err) {
      console.error('Error cancelling reservation:', err);
      setError('Ошибка при отмене бронирования');
    }
  };

  const handleSeatReservation = async (reservationId: string) => {
    try {
      await RestaurantService.seatReservation(reservationId);
      setError(null);
    } catch (err) {
      console.error('Error seating reservation:', err);
      setError('Ошибка при посадке гостя');
    }
  };

  const handleUnseatReservation = async (reservationId: string) => {
    try {
      await RestaurantService.unseatReservation(reservationId);
      setError(null);
    } catch (err) {
      console.error('Error unseating reservation:', err);
      setError('Ошибка при освобождении столика');
    }
  };

  const handleResetTestData = async () => {
    if (!confirm('Вы уверены? Это удалит все текущие бронирования и создаст 10 тестовых бронирований на разные дни (вчера, сегодня, завтра).')) {
      return;
    }

    try {
      setLoading(true);
      await RestaurantService.resetTestData();
      setError(null);
    } catch (err) {
      console.error('Error resetting test data:', err);
      setError('Ошибка при сбросе данных');
    } finally {
      setLoading(false);
    }
  };

  const getStatusText = (status: Reservation['status']) => {
    switch (status) {
      case 'confirmed': return 'Подтверждено';
      case 'seated': return 'Посажен';
      case 'cancelled': return 'Отменено';
      case 'completed': return 'Завершено';
      default: return status;
    }
  };

  const getStatusVariant = (status: Reservation['status']): "default" | "secondary" | "destructive" | "success" => {
    switch (status) {
      case 'confirmed': return 'default';
      case 'seated': return 'success';
      case 'cancelled': return 'destructive';
      case 'completed': return 'secondary';
      default: return 'secondary';
    }
  };

  const availableTables = tables.filter(table => 
    table.status === 'available' || 
    (editingReservation && table.id === editingReservation.tableId)
  );

  // Получение предыдущих бронирований (completed и cancelled), ограниченных 10 записями
  const previousReservations = reservations
    .filter(r => r.status === 'cancelled' || r.status === 'completed')
    .sort((a, b) => new Date(b.reservationTime).getTime() - new Date(a.reservationTime).getTime())
    .slice(0, 10);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Навигация */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/">
                <Button variant="ghost" className="flex items-center gap-2 text-lg font-semibold">
                  <ArrowLeft className="h-5 w-5" />
                  Система управления столиками
                </Button>
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                onClick={handleResetTestData}
                variant="outline"
                className="flex items-center gap-2 text-orange-600 border-orange-600 hover:bg-orange-50"
                disabled={loading}
              >
                <RotateCcw className="h-4 w-4" />
                Сброс данных
              </Button>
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

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Calendar className="h-7 w-7 text-blue-600" />
            Управление бронированиями
          </h1>
          <Button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2"
            disabled={loading}
          >
            <Plus className="h-4 w-4" />
            Новое бронирование
          </Button>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="text-lg text-gray-600">Загрузка данных...</div>
          </div>
        )}

        {!loading && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Форма бронирования */}
          {showForm && (
            <div className="lg:col-span-1">
              <ReservationForm
                onSubmit={editingReservation ? handleEditReservation : handleCreateReservation}
                onCancel={() => {
                  setShowForm(false);
                  setEditingReservation(undefined);
                }}
                availableTables={availableTables}
                editingReservation={editingReservation}
              />
            </div>
          )}

          {/* Список бронирований */}
          <div className={showForm ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-600" />
                  Активные бронирования ({reservations.filter(r => r.status !== 'cancelled' && r.status !== 'completed').length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                
                {reservations.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">Нет бронирований</p>
                ) : (
                  <div className="space-y-4">
                    {reservations
                      .filter(r => r.status !== 'cancelled' && r.status !== 'completed')
                      .sort((a, b) => new Date(a.reservationTime).getTime() - new Date(b.reservationTime).getTime())
                      .map((reservation) => (
                      <Card key={reservation.id} className="p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                              <Users className="h-4 w-4" />
                              {reservation.guestName}
                            </h3>
                            <p className="text-sm text-gray-600 flex items-center gap-2 mt-1">
                              <Phone className="h-3 w-3" />
                              {reservation.guestPhone}
                            </p>
                          </div>
                          <Badge variant={getStatusVariant(reservation.status)}>
                            {getStatusText(reservation.status)}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-gray-600 mb-3">
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4" />
                            <span className="font-medium">Гостей:</span> {reservation.partySize}
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            <span className="font-medium">Время:</span> {formatDate(reservation.reservationTime)}
                          </div>
                          {reservation.tableId && (
                            <div className="flex items-center gap-2">
                              <span className="font-medium">Столик:</span> {' '}
                              {tables.find(t => t.id === reservation.tableId)?.number || 'Не найден'}
                            </div>
                          )}
                        </div>
                        
                        {reservation.specialRequests && (
                          <p className="text-sm text-gray-600 mb-3 flex items-start gap-2">
                            <MessageSquare className="h-4 w-4 mt-0.5 flex-shrink-0" />
                            <span>
                              <span className="font-medium">Особые запросы:</span> {reservation.specialRequests}
                            </span>
                          </p>
                        )}
                        
                        <div className="flex gap-2 flex-wrap">
                          {reservation.status === 'confirmed' && (
                            <>
                              <Button
                                onClick={() => handleSeatReservation(reservation.id)}
                                variant="success"
                                size="sm"
                                className="flex items-center gap-2"
                              >
                                <UserCheck className="h-3 w-3" />
                                Посадить
                              </Button>
                              <Button
                                onClick={() => {
                                  setEditingReservation(reservation);
                                  setShowForm(true);
                                }}
                                variant="default"
                                size="sm"
                                className="flex items-center gap-2"
                              >
                                <Edit className="h-3 w-3" />
                                Редактировать
                              </Button>
                              <Button
                                onClick={() => handleCancelReservation(reservation.id)}
                                variant="destructive"
                                size="sm"
                                className="flex items-center gap-2"
                              >
                                <Trash2 className="h-3 w-3" />
                                Отменить бронирование
                              </Button>
                            </>
                          )}
                          {reservation.status === 'seated' && (
                            <Button
                              onClick={() => handleUnseatReservation(reservation.id)}
                              variant="outline"
                              size="sm"
                              className="flex items-center gap-2"
                            >
                              <UserMinus className="h-3 w-3" />
                              Освободить столик
                            </Button>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Блок предыдущих бронирований */}
            {previousReservations.length > 0 && (
              <Card className="mt-6">
                <CardHeader>
                  <button
                    onClick={() => setShowPreviousReservations(!showPreviousReservations)}
                    className="flex items-center justify-between w-full text-left hover:bg-gray-50 rounded p-2 -m-2"
                  >
                    <CardTitle className="flex items-center gap-2">
                      <History className="h-5 w-5 text-gray-600" />
                      Предыдущие бронирования ({previousReservations.length})
                    </CardTitle>
                    {showPreviousReservations ? (
                      <ChevronUp className="h-5 w-5 text-gray-400" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-gray-400" />
                    )}
                  </button>
                </CardHeader>
                
                {showPreviousReservations && (
                  <CardContent>
                    <div className="space-y-4">
                      {previousReservations.map((reservation) => (
                        <Card key={reservation.id} className="p-4 bg-gray-50">
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex-1">
                              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                                <Users className="h-4 w-4" />
                                {reservation.guestName}
                              </h3>
                              <p className="text-sm text-gray-600 flex items-center gap-2 mt-1">
                                <Phone className="h-3 w-3" />
                                {reservation.guestPhone}
                              </p>
                            </div>
                            <Badge variant={getStatusVariant(reservation.status)}>
                              {getStatusText(reservation.status)}
                            </Badge>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-gray-600 mb-3">
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4" />
                              <span className="font-medium">Гостей:</span> {reservation.partySize}
                            </div>
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4" />
                              <span className="font-medium">Время:</span> {formatDate(reservation.reservationTime)}
                            </div>
                            {reservation.tableId && (
                              <div className="flex items-center gap-2">
                                <span className="font-medium">Столик:</span> {' '}
                                {tables.find(t => t.id === reservation.tableId)?.number || 'Не найден'}
                              </div>
                            )}
                          </div>
                          
                          {reservation.specialRequests && (
                            <p className="text-sm text-gray-600 mb-3 flex items-start gap-2">
                              <MessageSquare className="h-4 w-4 mt-0.5 flex-shrink-0" />
                              <span>
                                <span className="font-medium">Особые запросы:</span> {reservation.specialRequests}
                              </span>
                            </p>
                          )}
                          
                          {/* Показываем дату создания для завершенных бронирований */}
                          <div className="text-xs text-gray-500 mt-2">
                            Создано: {formatDate(reservation.createdAt)}
                          </div>
                        </Card>
                      ))}
                    </div>
                    
                    {reservations.filter(r => r.status === 'cancelled' || r.status === 'completed').length > 10 && (
                      <div className="text-center mt-4">
                        <p className="text-sm text-gray-500">
                          Показаны последние 10 записей из {reservations.filter(r => r.status === 'cancelled' || r.status === 'completed').length} всего
                        </p>
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            )}
          </div>
          </div>
        )}
      </main>
    </div>
  );
}
