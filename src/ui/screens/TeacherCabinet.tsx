import { useTranslation } from 'react-i18next';
import { Button } from '@/ui/components/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/components/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { useGameStore } from '@/store/gameStore';

export function TeacherCabinet() {
  const { t } = useTranslation();
  const setScreen = useGameStore((s) => s.setScreen);

  return (
    <div className="min-h-screen w-full bg-brand-cream p-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <Button variant="ghost" onClick={() => setScreen('menu')}>
            {t('common.backToMenu')}
          </Button>
          <h1 className="text-2xl font-bold text-brand-blue">{t('teacher.title')}</h1>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>{t('teacher.placeholder')}</CardTitle>
            <CardDescription>{t('game.comingSoon')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="students">
              <TabsList>
                <TabsTrigger value="students">{t('teacher.students')}</TabsTrigger>
                <TabsTrigger value="dashboard">{t('teacher.dashboard')}</TabsTrigger>
                <TabsTrigger value="scenarios">{t('teacher.scenarios')}</TabsTrigger>
              </TabsList>
              <TabsContent value="students" className="text-sm text-muted-foreground">
                Список из 20 студентов (Faker.js) появится в Промпте 6.
              </TabsContent>
              <TabsContent value="dashboard" className="text-sm text-muted-foreground">
                Графики активности (Recharts) появятся в Промпте 6.
              </TabsContent>
              <TabsContent value="scenarios" className="text-sm text-muted-foreground">
                Конструктор сценариев — мокап в Промпте 6.
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
