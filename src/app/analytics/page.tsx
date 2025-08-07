import { getAnalytics, getOccupancyRate, getRevenueEstimate } from '@/lib/analytics';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { formatCurrency, formatTime } from '@/lib/utils';
import { ArrowLeft, Calendar, BarChart3, Users, Clock, DollarSign, TrendingUp, AlertTriangle, CheckCircle, Info } from 'lucide-react';

// Revalidate каждые 30 секунд для обновления данных
export const revalidate = 30;

export default async function AnalyticsPage() {
  let analytics;
  let error = null;

  try {
    analytics = await getAnalytics();
  } catch (err) {
    console.error('Error loading analytics:', err);
    error = 'Ошибка загрузки аналитики';
    // Создаем пустые данные для отображения
    analytics = {
      dailyCovers: 0,
      averageDiningTime: 0,
      totalTables: 0,
      occupiedTables: 0,
      reservedTables: 0,
      reservationsToday: 0,
      walkInsToday: 0,
      peakHour: '19:00',
      peakHourReservations: 0,
      hourlyDistribution: [],
    };
  }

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
              <Link href="/reservations">
                <Button variant="default" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Бронирования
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

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="h-7 w-7 text-green-600" />
            Аналитика ресторана
          </h1>
          <p className="text-gray-600">Статистика за сегодня ({new Date().toLocaleDateString('ru-RU')})</p>
        </div>

        {/* Основные метрики */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="flex items-center p-6">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Обслужено гостей</p>
                <p className="text-2xl font-bold text-gray-900">{analytics.dailyCovers}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center p-6">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <Clock className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Среднее время обеда</p>
                <p className="text-2xl font-bold text-gray-900">{formatTime(analytics.averageDiningTime)}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center p-6">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Calendar className="h-6 w-6 text-yellow-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Бронирований сегодня</p>
                <p className="text-2xl font-bold text-gray-900">{analytics.reservationsToday}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center p-6">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Гости без брони</p>
                <p className="text-2xl font-bold text-gray-900">{analytics.walkInsToday}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Детальная статистика */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Загруженность столиков */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-blue-600" />
                Загруженность столиков
              </CardTitle>
            </CardHeader>
            <CardContent>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Общее количество столиков</span>
                <span className="font-semibold">{analytics.totalTables}</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Занятые столики</span>
                <span className="font-semibold text-red-600">{analytics.occupiedTables}</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Забронированные столики</span>
                <span className="font-semibold text-yellow-600">
                  {analytics.reservedTables}
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Свободные столики</span>
                <span className="font-semibold text-green-600">
                  {analytics.totalTables - analytics.occupiedTables - analytics.reservedTables}
                </span>
              </div>
              
              <div className="pt-4 border-t">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Процент загруженности</span>
                  <span className="font-bold text-lg">{getOccupancyRate(analytics)}%</span>
                </div>
                
                <div className="mt-2 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${getOccupancyRate(analytics)}%` }}
                  ></div>
                </div>
              </div>
            </div>
            </CardContent>
          </Card>

          {/* Финансовые показатели */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-green-600" />
                Финансовые показатели
              </CardTitle>
            </CardHeader>
            <CardContent>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Оценка выручки за день</span>
                <span className="font-bold text-lg text-green-600">
                  {formatCurrency(getRevenueEstimate(analytics))}
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Средний чек</span>
                <span className="font-semibold">{formatCurrency(1500)}</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Доход с бронирований</span>
                <span className="font-semibold">
                  {formatCurrency(analytics.reservationsToday * 1500)}
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Доход с гостей без брони</span>
                <span className="font-semibold">
                  {formatCurrency(analytics.walkInsToday * 1500)}
                </span>
              </div>
              
              <div className="pt-4 border-t">
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-1">Прогноз выручки на месяц</p>
                  <p className="text-2xl font-bold text-green-600">
                    {formatCurrency(getRevenueEstimate(analytics) * 30)}
                  </p>
                </div>
              </div>
            </div>
            </CardContent>
          </Card>
        </div>

        {/* Пиковые часы */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-purple-600" />
              Анализ пиковых часов
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Пиковый час */}
              <div className="space-y-4">
                <div className="text-center p-6 bg-purple-50 rounded-lg">
                  <h3 className="text-lg font-semibold text-purple-800 mb-2">Пиковый час</h3>
                  <div className="text-3xl font-bold text-purple-600 mb-1">
                    {analytics.peakHour}
                  </div>
                  <p className="text-sm text-purple-600">
                    {analytics.peakHourReservations || 0} {(analytics.peakHourReservations || 0) === 1 ? 'бронирование' : 
                     (analytics.peakHourReservations || 0) < 5 ? 'бронирования' : 'бронирований'}
                  </p>
                </div>
                
                <div className="text-center">
                  <p className="text-sm text-gray-600">
                    Самое загруженное время работы ресторана
                  </p>
                </div>
              </div>

              {/* Распределение по часам */}
              <div className="space-y-3">
                <h3 className="font-semibold text-gray-700 mb-3">Распределение бронирований по часам</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {(analytics.hourlyDistribution || []).map((item) => (
                    <div key={item.hour} className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-600 w-16">{item.hour}</span>
                      <div className="flex-1 mx-3">
                        <div className="bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full transition-all duration-300 ${
                              item.hour === analytics.peakHour 
                                ? 'bg-purple-600' 
                                : 'bg-purple-400'
                            }`}
                            style={{ 
                              width: `${(analytics.peakHourReservations || 0) > 0 
                                ? (item.count / (analytics.peakHourReservations || 1)) * 100 
                                : 0}%` 
                            }}
                          ></div>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-gray-700 w-8 text-right">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Рекомендации */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="h-5 w-5 text-blue-600" />
              Рекомендации
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {getOccupancyRate(analytics) > 80 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <h3 className="font-semibold text-red-800 mb-2 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Высокая загруженность
                  </h3>
                  <p className="text-sm text-red-700">
                    Загруженность столиков превышает 80%. Рассмотрите возможность 
                    оптимизации времени обслуживания или временного увеличения количества посадочных мест.
                  </p>
                </div>
              )}
              
              {analytics.averageDiningTime > 90 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h3 className="font-semibold text-yellow-800 mb-2 flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Долгое время обеда
                  </h3>
                  <p className="text-sm text-yellow-700">
                    Среднее время обеда превышает 90 минут. Проверьте эффективность 
                    работы кухни и обслуживания.
                  </p>
                </div>
              )}
              
              {analytics.walkInsToday > analytics.reservationsToday && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Много гостей без брони
                  </h3>
                  <p className="text-sm text-blue-700">
                    Количество гостей без брони превышает количество бронирований. 
                    Рассмотрите стимулирование предварительных бронирований.
                  </p>
                </div>
              )}
              
              {getOccupancyRate(analytics) < 50 && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h3 className="font-semibold text-green-800 mb-2 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Низкая загруженность
                  </h3>
                  <p className="text-sm text-green-700">
                    Загруженность менее 50%. Хорошее время для планового обслуживания 
                    оборудования или обучения персонала.
                  </p>
                </div>
              )}

              {(analytics.peakHourReservations || 0) >= 3 && (
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <h3 className="font-semibold text-purple-800 mb-2 flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Пиковая нагрузка в {analytics.peakHour}
                  </h3>
                  <p className="text-sm text-purple-700">
                    В {analytics.peakHour} зарегистрировано {analytics.peakHourReservations || 0} бронирований. 
                    Рекомендуется увеличить персонал и подготовиться к высокой нагрузке.
                  </p>
                </div>
              )}

              {(analytics.hourlyDistribution || []).filter(h => h.count === 0).length > 5 && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <h3 className="font-semibold text-orange-800 mb-2 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Много свободных часов
                  </h3>
                  <p className="text-sm text-orange-700">
                    Обнаружено много часов без бронирований. Рассмотрите проведение 
                    акций или специальных предложений для увеличения посещаемости.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
