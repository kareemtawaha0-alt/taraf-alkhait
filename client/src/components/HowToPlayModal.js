import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GAME_TYPES } from '@almokhber/shared';

const CODENAMES_STEPS = [
  {
    icon: 'account-group-outline',
    title: 'قسّموا الفرق',
    text: 'لازم يكون في كل فريق ليدر ولاعب واحد على الأقل.'
  },
  {
    icon: 'key-outline',
    title: 'الليدر يرسل الرقم',
    text: 'الليدر يرسل عدد المحاولات. ممكن يكتب كلمة مع الرقم أو الرقم فقط.'
  },
  {
    icon: 'gesture-tap-button',
    title: 'اختاروا البطاقات',
    text: 'لاعبو الفريق يختارون البطاقات بعد إرسال الرقم.'
  },
  {
    icon: 'timer-outline',
    title: 'الوقت يبدأ بعد الرقم',
    text: 'التايمر لا يبدأ إلا بعد ما الليدر يرسل رقم المحاولات.'
  },
  {
    icon: 'flag-checkered',
    title: 'الفوز',
    text: 'الفريق الذي يكشف كل بطاقاته أولاً يفوز.'
  },
  {
    icon: 'skull-outline',
    title: 'احذر القاتل',
    text: 'إذا اختار الفريق بطاقة القاتل، يخسر فوراً.'
  }
];

const HINT_STEPS = [
  {
    icon: 'account-group-outline',
    title: 'جلسة على جهاز واحد',
    text: 'واحد يدير اللعبة من التلفون أو اللابتوب، وباقي اللاعبين يتناقشون حول الشاشة.'
  },
  {
    icon: 'pencil-outline',
    title: 'سمّوا الفريقين',
    text: 'قبل البداية اكتبوا اسم الفريق الأول والثاني. ما في اختيار لاعبين داخل التطبيق.'
  },
  {
    icon: 'shape-outline',
    title: 'اختاروا نوع السؤال كل دور',
    text: 'كل فريق في دوره يختار نوع السؤال: من أنا، وين أنا، ما الرابط، وغيرها.'
  },
  {
    icon: 'lightbulb-on-outline',
    title: 'الهنتات تنزل تدريجيًا',
    text: 'كل سؤال فيه 4 هنتات. كل ما تجاوبوا أبكر، النقاط أعلى: 40، 30، 20، 10.'
  },
  {
    icon: 'eye-outline',
    title: 'اكشفوا الإجابة',
    text: 'بعد ما الفريق يحكي جوابه، اكشفوا الإجابة وحددوا كم نقطة ومين أخذها.'
  },
  {
    icon: 'trophy-outline',
    title: 'الفوز',
    text: 'للفريق ألاعلى نقاط يفوز '
  }
];

export default function HowToPlayModal({ visible, onClose, mode = GAME_TYPES.CODENAMES }) {
  const isHint = mode === GAME_TYPES.HINT;
  const steps = isHint ? HINT_STEPS : CODENAMES_STEPS;

  if (!visible) return null;

  return (
    <View style={styles.overlay} pointerEvents="auto">
      <Pressable style={styles.backdropTap} onPress={onClose} />

      <View style={styles.panel}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <MaterialCommunityIcons name="close" size={22} color="#F8E8B7" />
          </Pressable>

          <View style={styles.titleBlock}>
            <Text style={styles.title}>كيف نلعب {isHint ? 'راس براس؟' : 'كود نيمز؟'}</Text>
            <Text style={styles.subtitle}>
              {isHint ? 'جلسة تلميحات ونقاط' : 'شرح سريع قبل بداية الجولة'}
            </Text>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.steps}>
          {steps.map((step, index) => (
            <View key={step.title} style={styles.stepCard}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{index + 1}</Text>
              </View>

              <View style={styles.stepContent}>
                <View style={styles.stepTitleRow}>
                  <MaterialCommunityIcons name={step.icon} size={22} color="#D9B45B" />
                  <Text style={styles.stepTitle}>{step.title}</Text>
                </View>

                <Text style={styles.stepText}>{step.text}</Text>
              </View>
            </View>
          ))}

          <View style={styles.tipBox}>
            <MaterialCommunityIcons name="lightbulb-on-outline" size={24} color="#D9B45B" />
            <Text style={styles.tipText}>
              {isHint
                ? 'نصيحة: خلو الشخص اللي ماسك الجهاز محايد قدر الإمكان، أو اتفقوا إنه بس يكبس حسب قرار الفريق.'
                : 'نصيحة: اتفقوا مين يكبس البطاقات قبل ما تبدأ الجولة، خصوصاً إذا الفريق فيه أكثر من لاعب.'}
            </Text>
          </View>
        </ScrollView>

        <Pressable onPress={onClose} style={styles.doneButton}>
          <Text style={styles.doneText}>فهمت، يلا نلعب</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.64)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    zIndex: 999,
    elevation: 999
  },

  backdropTap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  },

  panel: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '86%',
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: 'rgba(212,175,55,0.42)',
    backgroundColor: '#041830',
    padding: 16,
    shadowColor: '#D9B45B',
    shadowOpacity: 0.22,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 1000
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12
  },

  closeButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.30)',
    backgroundColor: 'rgba(212,175,55,0.09)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  titleBlock: {
    alignItems: 'flex-end',
    flex: 1,
    marginLeft: 12
  },

  title: {
    color: '#D9B45B',
    fontSize: 23,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  subtitle: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 3
  },

  steps: {
    gap: 11,
    paddingBottom: 6
  },

  stepCard: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: 11,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.035)',
    padding: 12
  },

  stepNumber: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(212,175,55,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.34)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  stepNumberText: {
    color: '#F8E8B7',
    fontSize: 15,
    fontWeight: '900'
  },

  stepContent: {
    flex: 1,
    alignItems: 'flex-end'
  },

  stepTitleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8
  },

  stepTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  stepText: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 21,
    marginTop: 6
  },

  tipBox: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.24)',
    backgroundColor: 'rgba(212,175,55,0.08)',
    padding: 14
  },

  tipText: {
    flex: 1,
    color: '#F7ECD0',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 21
  },

  doneButton: {
    minHeight: 52,
    borderRadius: 18,
    backgroundColor: '#B89643',
    borderWidth: 1,
    borderColor: 'rgba(255,224,146,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14
  },

  doneText: {
    color: '#F8E8B7',
    fontSize: 17,
    fontWeight: '900',
    writingDirection: 'rtl'
  }
});
