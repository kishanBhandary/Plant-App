import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { Colors, Radius, Spacing } from '../theme/tokens';

interface WeeklyChartProps {
  data: Array<{ day: string; date: string; count: number }>;
}

export function WeeklyWateringChart({ data }: WeeklyChartProps) {
  const width = 300;
  const height = 130;
  const padX = 18;
  const padTop = 16;
  const padBottom = 26;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;
  const maxVal = Math.max(1, ...data.map((d) => d.count));

  const points = data.map((d, i) => {
    const x = padX + (data.length > 1 ? (i / (data.length - 1)) * plotW : plotW / 2);
    const y = padTop + plotH - (d.count / maxVal) * plotH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${padTop + plotH} L ${points[0].x.toFixed(1)} ${padTop + plotH} Z`
      : '';

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>A LITTLE WATER GOES A LONG WAY</Text>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Watering rhythm</Text>
        <Text style={styles.period}>Last 7 days</Text>
      </View>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="waterArea" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={Colors.primaryLight} stopOpacity={0.35} />
            <Stop offset="100%" stopColor={Colors.primaryLight} stopOpacity={0.02} />
          </LinearGradient>
        </Defs>
        {areaPath ? <Path d={areaPath} fill="url(#waterArea)" /> : null}
        {linePath ? (
          <Path d={linePath} fill="none" stroke={Colors.primaryMid} strokeWidth={2.5} />
        ) : null}
        {points.map((p) => (
          <React.Fragment key={p.date}>
            <Circle cx={p.x} cy={p.y} r={3.5} fill={Colors.primary} stroke={Colors.white} strokeWidth={1.5} />
            <SvgText
              x={p.x}
              y={height - 6}
              fontSize={10}
              fill={Colors.textMuted}
              textAnchor="middle"
            >
              {p.day}
            </SvgText>
          </React.Fragment>
        ))}
      </Svg>
    </View>
  );
}

interface MonthlyChartProps {
  data: Array<{ month: string; count: number }>;
}

export function MonthlyCareChart({ data }: MonthlyChartProps) {
  const width = 300;
  const height = 130;
  const padX = 16;
  const padTop = 16;
  const padBottom = 26;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;
  const maxVal = Math.max(1, ...data.map((d) => d.count));
  const slotW = plotW / Math.max(1, data.length);
  const barW = Math.min(24, slotW * 0.55);

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>STEADY CARE, HAPPY PLANTS</Text>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Care over time</Text>
        <Text style={styles.period}>6 months</Text>
      </View>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {data.map((d, i) => {
          const barH = Math.max(3, (d.count / maxVal) * plotH);
          const x = padX + i * slotW + (slotW - barW) / 2;
          const y = padTop + plotH - barH;
          return (
            <React.Fragment key={d.month}>
              <Rect x={x} y={y} width={barW} height={barH} rx={4} fill={Colors.lime} />
              <SvgText
                x={x + barW / 2}
                y={height - 6}
                fontSize={10}
                fill={Colors.textMuted}
                textAnchor="middle"
              >
                {d.month}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

export function ConsistencyRing({ rate }: { rate: number }) {
  const size = 96;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, rate));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>THE LAST 30 DAYS</Text>
      <Text style={styles.title}>Care consistency</Text>
      <View style={styles.ringRow}>
        <View style={styles.ringBox}>
          <Svg width={size} height={size}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={Colors.surfaceMuted}
              strokeWidth={strokeWidth}
              fill="none"
            />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={Colors.primaryMid}
              strokeWidth={strokeWidth}
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={offset}
              strokeLinecap="round"
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              fill="none"
            />
          </Svg>
          <View style={styles.ringCenter}>
            <Text style={styles.ringValue}>{clamped}%</Text>
            <Text style={styles.ringSub}>done</Text>
          </View>
        </View>
        <View style={styles.ringCopy}>
          <Text style={styles.ringHeadline}>Care is a practice.</Text>
          <Text style={styles.ringBody}>
            Every small check-in adds up to a thriving offline garden.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.textMuted,
    marginBottom: 4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  period: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  ringRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    marginTop: Spacing.md,
  },
  ringBox: {
    width: 96,
    height: 96,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  ringValue: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primary,
  },
  ringSub: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  ringCopy: {
    flex: 1,
  },
  ringHeadline: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  ringBody: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.textSecondary,
  },
});
