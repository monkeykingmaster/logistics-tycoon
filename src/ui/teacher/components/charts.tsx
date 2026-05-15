import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';

const COLOR = {
  orange: '#FF8B3D',
  blue: '#2B4570',
  green: '#52B788',
  red: '#E63946',
  yellow: '#FFD166',
};

interface ActivityPoint {
  date: string;
  sessions: number;
}

export function ActivityLineChart({ data }: { data: ActivityPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="activity-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLOR.orange} stopOpacity={0.4} />
            <stop offset="100%" stopColor={COLOR.orange} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#00000010" />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 10, fill: '#2B4570' }}
          tickFormatter={(d: string) => d.slice(5)}
        />
        <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#2B4570' }} />
        <Tooltip
          contentStyle={{ borderRadius: 8, border: '1px solid #2B457020', fontSize: 12 }}
          labelStyle={{ color: '#2B4570', fontWeight: 600 }}
        />
        <Area
          type="monotone"
          dataKey="sessions"
          stroke={COLOR.orange}
          strokeWidth={2}
          fill="url(#activity-fill)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

interface GradeBucket {
  grade: number;
  count: number;
}

export function GradeDistributionBarChart({ data }: { data: GradeBucket[] }) {
  const colorFor = (g: number) =>
    g === 5 ? COLOR.green : g === 4 ? '#7CC4A1' : g === 3 ? COLOR.yellow : COLOR.red;
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#00000010" />
        <XAxis dataKey="grade" tick={{ fontSize: 10, fill: '#2B4570' }} />
        <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#2B4570' }} />
        <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
        <Bar dataKey="count" radius={[6, 6, 0, 0]}>
          {data.map((d) => (
            <Cell key={d.grade} fill={colorFor(d.grade)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

interface ValuationPoint {
  index: number;
  valuation: number;
  scenario: string;
}

export function ValuationLineChart({ data }: { data: ValuationPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#00000010" />
        <XAxis
          dataKey="index"
          tick={{ fontSize: 10, fill: '#2B4570' }}
          tickFormatter={(v: number) => `#${v + 1}`}
        />
        <YAxis
          tick={{ fontSize: 10, fill: '#2B4570' }}
          tickFormatter={(v: number) => `${(v / 1_000_000).toFixed(0)} млн`}
        />
        <Tooltip
          contentStyle={{ borderRadius: 8, fontSize: 12 }}
          labelFormatter={(v: number) => `Сессия #${v + 1}`}
          formatter={(value: number) => [`${(value / 1_000_000).toFixed(1)} млн ₽`, 'Стоимость']}
        />
        <Line
          type="monotone"
          dataKey="valuation"
          stroke={COLOR.orange}
          strokeWidth={2}
          dot={{ r: 4, fill: COLOR.orange }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

interface SkillPoint {
  skill: string;
  value: number;
}

export function SkillsRadarChart({ data }: { data: SkillPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <RadarChart data={data} outerRadius="78%">
        <PolarGrid stroke="#00000015" />
        <PolarAngleAxis dataKey="skill" tick={{ fontSize: 10, fill: '#2B4570' }} />
        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fill: '#2B457060' }} />
        <Radar
          name="Навыки"
          dataKey="value"
          stroke={COLOR.orange}
          fill={COLOR.orange}
          fillOpacity={0.3}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}

interface MistakeSlice {
  type: string;
  count: number;
}

export function MistakesPieChart({ data }: { data: MistakeSlice[] }) {
  const palette = [
    COLOR.red, COLOR.orange, COLOR.yellow, COLOR.green,
    COLOR.blue, '#9B5DE5', '#00BBF9', '#F15BB5',
  ];
  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={data}
          dataKey="count"
          nameKey="type"
          cx="50%"
          cy="50%"
          outerRadius={80}
          innerRadius={40}
          paddingAngle={2}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={palette[i % palette.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
