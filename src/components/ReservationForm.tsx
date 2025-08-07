'use client';

import { useState } from 'react';
import { Reservation, Table } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { User, Phone, Users, Calendar, MessageSquare, MapPin } from 'lucide-react';

interface ReservationFormProps {
  onSubmit: (reservation: Omit<Reservation, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
  availableTables: Table[];
  editingReservation?: Reservation;
}

export default function ReservationForm({ 
  onSubmit, 
  onCancel, 
  availableTables,
  editingReservation 
}: ReservationFormProps) {
  const [formData, setFormData] = useState({
    guestName: editingReservation?.guestName || '',
    guestPhone: editingReservation?.guestPhone || '',
    partySize: editingReservation?.partySize || 2,
    reservationTime: editingReservation?.reservationTime 
      ? new Date(editingReservation.reservationTime).toISOString().slice(0, 16)
      : '',
    specialRequests: editingReservation?.specialRequests || '',
    tableId: editingReservation?.tableId || '',
    status: editingReservation?.status || 'confirmed' as const,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.guestName.trim()) {
      newErrors.guestName = 'Имя гостя обязательно';
    }

    if (!formData.guestPhone.trim()) {
      newErrors.guestPhone = 'Телефон обязателен';
    }

    if (formData.partySize < 1 || formData.partySize > 20) {
      newErrors.partySize = 'Количество гостей должно быть от 1 до 20';
    }

    if (!formData.reservationTime) {
      newErrors.reservationTime = 'Дата и время обязательны';
    } else {
      const reservationDate = new Date(formData.reservationTime);
      const now = new Date();
      if (reservationDate < now) {
        newErrors.reservationTime = 'Нельзя бронировать на прошедшее время';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    onSubmit({
      guestName: formData.guestName,
      guestPhone: formData.guestPhone,
      partySize: formData.partySize,
      reservationTime: new Date(formData.reservationTime),
      specialRequests: formData.specialRequests || undefined,
      tableId: formData.tableId || undefined,
      status: formData.status,
    });
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Очищаем ошибку при изменении поля
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-blue-600" />
          {editingReservation ? 'Редактировать бронирование' : 'Новое бронирование'}
        </CardTitle>
      </CardHeader>
      <CardContent>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Имя гостя */}
        <div>
          <label htmlFor="guestName" className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
            <User className="h-4 w-4" />
            Имя гостя *
          </label>
          <input
            type="text"
            id="guestName"
            value={formData.guestName}
            onChange={(e) => handleInputChange('guestName', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.guestName ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Введите имя гостя"
          />
          {errors.guestName && <p className="mt-1 text-sm text-red-600">{errors.guestName}</p>}
        </div>

        {/* Телефон */}
        <div>
          <label htmlFor="guestPhone" className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
            <Phone className="h-4 w-4" />
            Телефон *
          </label>
          <input
            type="tel"
            id="guestPhone"
            value={formData.guestPhone}
            onChange={(e) => handleInputChange('guestPhone', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.guestPhone ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="+7 (999) 123-45-67"
          />
          {errors.guestPhone && <p className="mt-1 text-sm text-red-600">{errors.guestPhone}</p>}
        </div>

        {/* Размер группы */}
        <div>
          <label htmlFor="partySize" className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
            <Users className="h-4 w-4" />
            Количество гостей *
          </label>
          <input
            type="number"
            id="partySize"
            min="1"
            max="20"
            value={formData.partySize}
            onChange={(e) => handleInputChange('partySize', parseInt(e.target.value) || 1)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.partySize ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.partySize && <p className="mt-1 text-sm text-red-600">{errors.partySize}</p>}
        </div>

        {/* Дата и время */}
        <div>
          <label htmlFor="reservationTime" className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
            <Calendar className="h-4 w-4" />
            Дата и время *
          </label>
          <input
            type="datetime-local"
            id="reservationTime"
            value={formData.reservationTime}
            onChange={(e) => handleInputChange('reservationTime', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.reservationTime ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.reservationTime && <p className="mt-1 text-sm text-red-600">{errors.reservationTime}</p>}
        </div>

        {/* Выбор столика (опционально) */}
        <div>
          <label htmlFor="tableId" className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
            <MapPin className="h-4 w-4" />
            Предпочитаемый столик (необязательно)
          </label>
          <select
            id="tableId"
            value={formData.tableId}
            onChange={(e) => handleInputChange('tableId', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Любой подходящий столик</option>
            {availableTables
              .filter(table => table.capacity >= formData.partySize)
              .map(table => (
                <option key={table.id} value={table.id}>
                  Столик {table.number} ({table.capacity} мест)
                </option>
              ))}
          </select>
        </div>

        {/* Особые запросы */}
        <div>
          <label htmlFor="specialRequests" className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
            <MessageSquare className="h-4 w-4" />
            Особые запросы
          </label>
          <textarea
            id="specialRequests"
            rows={3}
            value={formData.specialRequests}
            onChange={(e) => handleInputChange('specialRequests', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Например: столик у окна, детский стульчик, день рождения..."
          />
        </div>

        {/* Кнопки */}
        <div className="flex gap-3 pt-4">
          <Button
            type="submit"
            className="flex-1"
          >
            {editingReservation ? 'Сохранить изменения' : 'Создать бронирование'}
          </Button>
          <Button
            type="button"
            onClick={onCancel}
            variant="outline"
            className="flex-1"
          >
            Отмена
          </Button>
        </div>
      </form>
      </CardContent>
    </Card>
  );
}
