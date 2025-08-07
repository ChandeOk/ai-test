'use client';

import { useState, useEffect } from 'react';
import { Table, TableStatus } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Users, Clock, CheckCircle } from 'lucide-react';

interface FloorPlanProps {
  onTableClick?: (table: Table) => void;
  tables: Table[];
}

export default function FloorPlan({ onTableClick, tables }: FloorPlanProps) {
  const [currentTables, setCurrentTables] = useState<Table[]>(tables);

  useEffect(() => {
    setCurrentTables(tables);
  }, [tables]);

  const getTableStatusColor = (status: TableStatus): string => {
    switch (status) {
      case 'available':
        return 'bg-green-500 hover:bg-green-600 border-green-600';
      case 'occupied':
        return 'bg-red-500 hover:bg-red-600 border-red-600';
      case 'reserved':
        return 'bg-yellow-500 hover:bg-yellow-600 border-yellow-600';
      default:
        return 'bg-gray-500 hover:bg-gray-600 border-gray-600';
    }
  };

  const getStatusText = (status: TableStatus): string => {
    switch (status) {
      case 'available':
        return 'Свободен';
      case 'occupied':
        return 'Занят';
      case 'reserved':
        return 'Забронирован';
      default:
        return 'Неизвестно';
    }
  };

  const handleTableClick = (table: Table) => {
    if (onTableClick) {
      onTableClick(table);
    }
  };

  return (
    <div className="w-full space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-6 w-6 text-blue-600" />
            План зала ресторана
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Легенда */}
          <div className="flex gap-6 mb-6">
            <div className="flex items-center gap-2">
              <Badge variant="available" className="w-4 h-4 p-0" />
              <span className="text-sm text-gray-700">Свободен</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="occupied" className="w-4 h-4 p-0" />
              <span className="text-sm text-gray-700">Занят</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="reserved" className="w-4 h-4 p-0" />
              <span className="text-sm text-gray-700">Забронирован</span>
            </div>
          </div>

          {/* План зала */}
          <div className="relative bg-white rounded-lg border-2 border-gray-300 min-h-[500px] overflow-hidden">
            {/* Фон зала */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-blue-100"></div>
            
            {/* Декоративные элементы */}
            <div className="absolute top-4 left-4 text-xs text-gray-500 bg-white px-2 py-1 rounded">Вход</div>
            <div className="absolute bottom-4 right-4 text-xs text-gray-500 bg-white px-2 py-1 rounded">Кухня</div>
            
            {/* Столики */}
            {currentTables.map((table) => (
              <div
                key={table.id}
                className={`absolute transition-all duration-200 transform hover:scale-105 ${getTableStatusColor(table.status)} rounded-lg border-2 flex flex-col items-center justify-center text-white font-semibold shadow-lg ${
                  table.status === 'available' || table.status === 'occupied' ? 'cursor-pointer' : 'cursor-default'
                }`}
                style={{
                  left: `${table.position?.x || 0}px`,
                  top: `${table.position?.y || 0}px`,
                  width: '80px',
                  height: '80px',
                }}
                onClick={() => handleTableClick(table)}
                title={`Столик ${table.number} - ${getStatusText(table.status)} (${table.capacity} мест)${
                  table.status === 'available' ? ' - клик для посадки гостя' : 
                  table.status === 'occupied' ? ' - клик для освобождения' : ''
                }`}
              >
                <div className="text-lg">{table.number}</div>
                <div className="text-xs opacity-90 flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {table.capacity}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Статистика */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-6">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div className="text-2xl font-bold text-green-700">
                {currentTables.filter(t => t.status === 'available').length}
              </div>
            </div>
            <div className="text-sm text-green-600 text-center">Свободных столиков</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-6">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="h-5 w-5 text-red-600" />
              <div className="text-2xl font-bold text-red-700">
                {currentTables.filter(t => t.status === 'occupied').length}
              </div>
            </div>
            <div className="text-sm text-red-600 text-center">Занятых столиков</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-6">
            <div className="flex items-center gap-2 mb-2">
              <Users className="h-5 w-5 text-yellow-600" />
              <div className="text-2xl font-bold text-yellow-700">
                {currentTables.filter(t => t.status === 'reserved').length}
              </div>
            </div>
            <div className="text-sm text-yellow-600 text-center">Забронированных</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
