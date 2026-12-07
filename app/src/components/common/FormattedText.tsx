import React from 'react';
import { StyleProp, Text, TextStyle } from 'react-native';

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '-': '₋',
  '=': '₌',
};

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
};

function toSubscript(str: string): string {
  const mapped = [...str].map((ch) => SUBSCRIPT_MAP[ch] ?? ch).join('');
  return mapped === str ? `_${str}` : mapped;
}

function toSuperscript(str: string): string {
  const mapped = [...str].map((ch) => SUPERSCRIPT_MAP[ch] ?? ch).join('');
  return mapped === str ? `^${str}` : mapped;
}

/**
 * Converts common LaTeX textbook expressions into clean readable Unicode math.
 */
export function formatMathText(raw: string): string {
  let s = raw.trim();

  // Named text commands and vectors
  s = s.replace(/\\xrightarrow\{([^}]*)\}/g, (_, label: string) => ` —(${formatMathText(label)})→ `);
  s = s.replace(/\\text\{([^}]*)\}/g, '$1');
  s = s.replace(/\\vec\{([^}]*)\}/g, '$1⃗');

  // Common fractions
  s = s.replace(/\\frac\{1\}\{2\}/g, '½');
  s = s.replace(/\\frac\{1\}\{3\}/g, '⅓');
  s = s.replace(/\\frac\{1\}\{4\}/g, '¼');
  s = s.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)');

  // Operators & Greek symbols
  s = s
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\div/g, '÷')
    .replace(/\\pm/g, '±')
    .replace(/\\rightarrow/g, '→')
    .replace(/\\leftarrow/g, '←')
    .replace(/\\Rightarrow/g, '⇒')
    .replace(/\\neq/g, '≠')
    .replace(/\\leq/g, '≤')
    .replace(/\\geq/g, '≥')
    .replace(/\\approx/g, '≈')
    .replace(/\\theta/g, 'θ')
    .replace(/\\pi/g, 'π')
    .replace(/\\Delta/g, 'Δ')
    .replace(/\\degree|\^\\circ/g, '°');

  // Subscripts & superscripts: _{abc}, _2, ^{2}, ^2
  s = s.replace(/_\{([^}]+)\}/g, (_, sub: string) => toSubscript(sub));
  s = s.replace(/_([0-9])/g, (_, d: string) => SUBSCRIPT_MAP[d] ?? `_${d}`);
  s = s.replace(/\^\{([^}]+)\}/g, (_, sup: string) => toSuperscript(sup));
  s = s.replace(/\^([0-9+\-])/g, (_, d: string) => SUPERSCRIPT_MAP[d] ?? `^${d}`);

  // Clean leftover braces & excessive spaces
  s = s.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
  return s;
}

export function formatChemicalFormula(formula: string): string {
  return formatMathText(formula);
}

interface Segment {
  text: string;
  bold?: boolean;
  italic?: boolean;
  math?: boolean;
}

function parseRichSegments(input: string): Segment[] {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|\$[^$]+\$)/g;
  const segments: Segment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: input.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      segments.push({ text: token.slice(2, -2), bold: true });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      segments.push({ text: token.slice(1, -1), italic: true });
    } else if (token.startsWith('$') && token.endsWith('$')) {
      segments.push({ text: formatMathText(token.slice(1, -1)), math: true });
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({ text: input.slice(lastIndex) });
  }

  return segments;
}

interface FormattedTextProps {
  text: string;
  style?: StyleProp<TextStyle>;
  boldStyle?: StyleProp<TextStyle>;
  mathStyle?: StyleProp<TextStyle>;
}

export function FormattedText({ text, style, boldStyle, mathStyle }: FormattedTextProps) {
  const segments = parseRichSegments(text);

  return (
    <Text style={style}>
      {segments.map((seg, idx) => {
        if (seg.bold) {
          return (
            <Text key={idx} style={[{ fontWeight: '700' }, boldStyle]}>
              {seg.text}
            </Text>
          );
        }
        if (seg.italic) {
          return (
            <Text key={idx} style={{ fontStyle: 'italic' }}>
              {seg.text}
            </Text>
          );
        }
        if (seg.math) {
          return (
            <Text key={idx} style={[{ fontWeight: '600' }, mathStyle]}>
              {seg.text}
            </Text>
          );
        }
        return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
      })}
    </Text>
  );
}

