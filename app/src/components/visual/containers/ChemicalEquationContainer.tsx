import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ChemicalEquationConfig } from '@ai-vathi/shared';
import { Palette, Typography, Radii } from '../../../theme/tokens';
import { formatChemicalFormula } from '../../common/FormattedText';
import { useI18n } from '../../../hooks/useI18n';

interface Props {
  config: ChemicalEquationConfig;
  caption?: string;
}

const STATE_SHORT: Record<string, string> = {
  solid: 's',
  liquid: 'l',
  gas: 'g',
  aqueous: 'aq',
};

export function ChemicalEquationContainer({ config, caption }: Props) {
  const { isTamil } = useI18n();
  const reactants = config.reactants || [];
  const products = config.products || [];

  const renderSpeciesChip = (
    species: ChemicalEquationConfig['reactants'][number],
    idx: number,
    total: number
  ) => (
    <React.Fragment key={idx}>
      <View style={styles.speciesChip}>
        <Text style={styles.formulaText}>
          {species.coefficient && species.coefficient > 1 ? `${species.coefficient}` : ''}
          {formatChemicalFormula(species.formula)}
          {species.state ? (
            <Text style={styles.stateText}> ({STATE_SHORT[species.state] || species.state})</Text>
          ) : null}
        </Text>
        {species.name ? (
          <Text style={[styles.nameText, isTamil && styles.textTamil]}>{species.name}</Text>
        ) : null}
      </View>
      {idx < total - 1 ? <Text style={styles.plusSign}>+</Text> : null}
    </React.Fragment>
  );

  return (
    <View style={styles.container}>
      {caption ? <Text style={[styles.caption, isTamil && styles.textTamil]}>{caption}</Text> : null}

      <View style={styles.canvas}>
        <View style={styles.header}>
          <Text style={styles.reactionTag}>
            {isTamil ? 'வேதிவினை சமன்பாடு' : 'CHEMICAL EQUATION'}
          </Text>
          {config.isBalanced ? (
            <Text style={styles.balancedBadge}>{isTamil ? 'சமப்படுத்தப்பட்டது' : 'BALANCED'}</Text>
          ) : null}
        </View>

        <View style={styles.equationPlate}>
          <View style={styles.speciesGroup}>
            {reactants.map((r, i) => renderSpeciesChip(r, i, reactants.length))}
          </View>

          <View style={styles.arrowGroup}>
            <Text style={styles.reactionArrow}>↓</Text>
            {config.conditions ? (
              <Text style={[styles.conditionsText, isTamil && styles.textTamil]}>
                {config.conditions}
              </Text>
            ) : null}
          </View>

          <View style={styles.speciesGroup}>
            {products.map((p, i) => renderSpeciesChip(p, i, products.length))}
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerNote, isTamil && styles.textTamil]}>
            {isTamil
              ? 'வினைபடுபொருட்கள் (மேலே) → வினைவிளைபொருட்கள் (கீழே)'
              : 'Reactants above yield products below; atom counts remain conserved.'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  caption: {
    ...Typography.caption,
    color: Palette.textSecondary,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  textTamil: {
    lineHeight: 20,
  },
  canvas: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 14,
  },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  reactionTag: {
    ...Typography.caption,
    color: Palette.subjectChemistry,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  balancedBadge: {
    color: Palette.success,
    fontWeight: '700',
    fontSize: 10,
    backgroundColor: Palette.successBg,
    borderWidth: 1,
    borderColor: Palette.successBorder,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.sm,
  },
  equationPlate: {
    backgroundColor: Palette.surfaceElevated,
    padding: 12,
    borderRadius: Radii.sm,
    gap: 10,
    alignItems: 'center',
  },
  speciesGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  speciesChip: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.sm,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
    maxWidth: '100%',
  },
  formulaText: {
    color: Palette.textPrimary,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  stateText: {
    color: Palette.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  nameText: {
    color: Palette.textSecondary,
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center',
  },
  plusSign: {
    color: Palette.textSecondary,
    fontSize: 16,
    fontWeight: '700',
  },
  arrowGroup: {
    alignItems: 'center',
    paddingVertical: 2,
  },
  reactionArrow: {
    color: Palette.brandPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  conditionsText: {
    color: Palette.warning,
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center',
  },
  footer: {
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  footerNote: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    textAlign: 'center',
  },
});
