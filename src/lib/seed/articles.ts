// VitalSense: Health Education seed content
// Status: DRAFT, pending clinical review (reviewedAt stays null until a
// qualified reviewer approves). Simple language, uncertainty-respecting.

export interface ArticleSeed {
  slug: string;
  category: string;
  titleEn: string; titleUr: string; titleSd: string;
  bodyEn: string; bodyUr: string; bodySd: string;
  readMinutes: number;
}

export const ARTICLES: ArticleSeed[] = [
  {
    slug: "fever-awareness", category: "fever", readMinutes: 3,
    titleEn: "Fever: When to Wait and When to Worry",
    titleUr: "بخار: کب انتظار کریں اور کب فکر کریں",
    titleSd: "بخار: ڪڏهن انتظار ڪجي ۽ ڪڏهن فڪر ڪجي",
    bodyEn: `Fever means body temperature of 38°C (100.4°F) or higher. It is usually the body fighting an infection, most often viral.

WHAT HELPS AT HOME
• Rest and drink plenty of clean fluids (water, soup, ORS).
• Paracetamol can reduce fever. Follow the pack dose. Never give aspirin to children.
• Wear light clothes; do not over-wrap or use ice baths.

SEE A DOCTOR WITHIN 1–2 DAYS IF
• Fever lasts more than 3 days, or keeps coming back.
• Fever with rash, body aches in mosquito season (dengue/malaria need a blood test).
• Burning urine, cough with phlegm, or throat pain with fever.
• You have diabetes, heart, or kidney disease.

GO TO EMERGENCY NOW IF
• A baby under 3 months has any fever.
• Fever with stiff neck, confusion, seizures, or unusual sleepiness.
• Difficulty breathing, blue lips, or no urine for 8+ hours.

This is general health education, not a diagnosis. When unsure, get checked.`,
    bodyUr: `بخار یعنی جسم کا درجہ حرارت 38 سینٹی گریڈ (100.4 فارن ہائیٹ) یا زیادہ۔ یہ عام طور پر جسم کا انفیکشن سے لڑنا ہوتا ہے، جو اکثر وائرل ہوتا ہے۔

گھر پر کیا فائدہ دیتا ہے
• آرام کریں اور صاف سیال چیزیں (پانی، سوپ، ORS) خوب لیں۔
• پیراسیٹامول بخار کم کر سکتا ہے۔ پیک کے مطابق خوراک لیں۔ بچوں کو کبھی ایسپرین نہ دیں۔
• ہلکے کپڑے پہنیں؛ زیادہ لپیٹنے یا برف کے غسل سے پرہیز کریں۔

1–2 دن میں ڈاکٹر سے ملیں اگر
• بخار 3 دن سے زیادہ رہے یا بار بار آئے۔
• بخار کے ساتھ دانے، یا مچھر کے موسم میں جسم درد (ڈینگی/ملیریا کے لیے خون ٹیسٹ ضروری)۔
• پیشاب میں جلن، بلغم والی کھانسی، یا بخار کے ساتھ گلے کا درد۔
• ذیابیطس، دل یا گردے کی بیماری ہو۔

فوراً ایمرجنسی میں جائیں اگر
• 3 ماہ سے چھوٹے بچے کو کوئی بھی بخار ہو۔
• بخار کے ساتھ گردن اکڑنا، بے چینی، دورے، یا غیر معمولی اونگھ۔
• سانس کی تکلیف، ہونٹ نیلے، یا 8 گھنٹے سے زیادہ پیشاب نہ آئے۔

یہ عمومی صحت تعلیم ہے، تشخیص نہیں۔ شک ہو تو معائنہ کروائیں۔`,
    bodySd: `بخار يعني جسم جي حرارت 38 سينٽي گريڊ يا وڌيڪ. اهو عام طور تي جسم جو انفيڪشن خلاف وڙهڻ آهي، گھڻو ڪري وائرل.

گهر ۾ ڇا ڪم اچي ٿو
• آرام ڪريو ۽ صاف مايعات (پاڻي، سوپ، ORS) گھڻو وٺو.
• پيراسيٽامول بخار گهٽائي سگهي ٿو. پيڪ مطابق خوراڪ. ٻارن کي ڪڏهن به ائسپرين نه ڏيو.
• هلڪا ڪپڙا پاڪو؛ گھڻو ويڙهڻ يا برف جي غسل کان پاسو ڪريو.

ڊاڪٽر وٽ 1–2 ڏينهن ۾ وڃو جيڪڏهن
• بخار 3 ڏينهن کان وڌيڪ رهي يا بار بار اچي.
• بخار سان گڏ داڻا، يا مچھر جي موسم ۾ جسم درد (ڊينگو/مليريا لاءِ رت جو ٽيسٽ).
• پيشاب ۾ ساڙ، بلغم سان کنگ، يا بخار سان ڪنٽ درد.
• شوگري، دل يا گرڊي جي بيماري هجي.

فوري ايمرجنسي ۾ وڃو جيڪڏهن
• 3 مهينن کان ننڍي ٻار کي ڪو به بخار هجي.
• بخار سان گردن سخت، ڦٽي، دورو، يا غير معمولي اونهو.
• ساهه جي تڪليف، وار نيلا، يا 8 ڪلاڪن کان وڌيڪ پيشاب نه اچي.

هي عام صحت تعليم آهي، تشخيص نه. شڪ هجي ته معائنو ڪرايو.`,
  },
  {
    slug: "dengue-awareness", category: "dengue", readMinutes: 4,
    titleEn: "Dengue: Warning Signs Every Family Should Know",
    titleUr: "ڈینگی: وہ خطرے کی علامات جو ہر گھر کو معلوم ہونی چاہئیں",
    titleSd: "ڊينگو: خطري جون علامتون جيڪي هر گهر کان خبر هجڻ گهرجن",
    bodyEn: `Dengue spreads through the bite of an infected Aedes mosquito, which bites mostly in the morning and late afternoon.

COMMON SIGNS (DAYS 1–3)
• High fever with severe body pain, headache, pain behind the eyes.
• Mild rash, nausea. A blood test (CBC / dengue NS1) confirms it.

CRITICAL WATCH WINDOW (DAYS 3–7)
Fever may fall, but this is when dengue can become dangerous. Watch daily for:
• Severe stomach pain, repeated vomiting.
• Bleeding gums or nose, black stool, red spots on skin.
• Extreme weakness, restlessness, cold clammy skin, no urine.

PREVENTION
• Empty standing water from tanks, coolers, tires, and pots every week.
• Use mosquito nets and repellents, full-sleeve clothes at dawn/dusk.

IF WARNING SIGNS APPEAR → go to a hospital emergency the same day. Do not take ibuprofen or aspirin with suspected dengue; use paracetamol only.

This is general health education, not a diagnosis.`,
    bodyUr: `ڈینگی متاثرہ ایڈیز مچھر کے کاٹنے سے پھیلتی ہے، جو صبح اور شام کو زیادہ کاٹتی ہے۔

عام علامات (پہلے 1–3 دن)
• شدید بخار، جسم درد، سر درد، آنکھوں کے پیچھے درد۔
• ہلکے دانے، متلی۔ خون ٹیسٹ (CBC / ڈینگی NS1) تصدیق کرتا ہے۔

خطرے کی نگرانی (دن 3–7)
بخار کم ہو سکتا ہے۔ مگر یہی وقت ڈینگی کا خطرناک دور ہوتا ہے۔ روز یہ دیکھیں:
• شدید پیٹ درد، بار بار قے۔
• مسوڑوں یا ناک سے خون، کالا پاخانہ، جلد پر سرخ دھبے۔
• بہت کمزوری، بے چینی، ٹھنڈی چپچپی جلد، پیشاب بند۔

بچاؤ
• ٹینکی، کولر، ٹائریں اور گملوں کا پانی ہر ہفتے خالی کریں۔
• مچھر دانی اور ریپیلنٹ استعمال کریں، صبح/شام آستین والے کپڑے۔

خطرے کی علامت ظاہر ہوں → اسی دن ہسپتال ایمرجنسی جائیں۔ ڈینگی کے شبہ میں آئیبوپروفین یا ایسپرین نہ لیں؛ صرف پیراسیٹامول۔

یہ عمومی صحت تعلیم ہے، تشخیص نہیں۔`,
    bodySd: `ڊينگو متاثر ٿيل اڊيز مچھر جي ڪٽڻ سان پکڙجي ٿو، جيڪو صبح ۽ شام گھڻو ڪٽي ٿو.

عام علامتون (پهرين 1–3 ڏينهن)
• وڏو بخار، جسم درد، سر درد، اکين جي پوئتي درد.
• هلڪا داڻا، متلي. رت جو ٽيسٽ (CBC / ڊينگو NS1) تصديق ڪري ٿو.

خطري جي نگراني (ڏينهن 3–7)
بخار گهٽجي سگهي ٿو. پر اهو ئي وقت ڊينگو جو خطرناڪ وقت هوندو آهي. روزانه ڏسو:
• شديد پيٽ درد، بار بار اُلٽي.
• مساڙهن يا نَڪ کان لهه، ڪارو پاخان، چمري تي ڪاڻيون.
• بلڪل ڪمزوري، بي چيني، ٿڌي چنبڙيل چمڙي، پيشاب بند.

بچاءُ
• ٽينڪي، ڪولر، ٽائر ۽ ٿانوَن جو پاڻي هر هفتي خالي ڪريو.
• مچهرجي ۽ ريپيلنٽ استعمال ڪريو، صبح/شام آستين وارا ڪپڙا.

خطري علامتون ظاهر ٿين → ساڳئي ڏينهن اسپتال ايمرجنسي وڃو. ڊينگو جي شڪ ۾ آئيوپروفين يا ائسپرين نه وٺو؛ رڳو پيرا سيٽامول.

هي عام صحت تعليم آهي، تشخيص نه.`,
  },
  {
    slug: "diabetes-awareness", category: "diabetes", readMinutes: 4,
    titleEn: "Diabetes: Daily Care and Danger Signs",
    titleUr: "ذیابیطس: روزمرہ دیکھ بھال اور خطرے کی علامات",
    titleSd: "شوگري: روزمره سنڀال ۽ خطرني علامتون",
    bodyEn: `Diabetes means blood sugar stays higher than normal. Pakistan has one of the highest diabetes rates in the region. Early care protects eyes, kidneys, heart and feet.

EVERY DAY
• Take medicines/insulin exactly as prescribed. Never skip or self-adjust.
• Choose whole grains (roti with bran), vegetables, lentils; limit sugar, sugary drinks, fried food.
• Walk 30 minutes most days if your doctor allows.
• Check feet daily for cuts or blisters; keep them clean and dry.

TARGETS (confirm with your doctor)
• Fasting sugar roughly 80–130 mg/dL; HbA1c usually below 7%.

DANGER: SEE A DOCTOR SOON
• Repeated low sugars (shaking, sweating, confusion). Treat with glucose or a sweet drink immediately.
• Fever, vomiting, deep fast breathing or fruity breath smell. This could be a serious sugar emergency (ketoacidosis).
• Any foot wound that is not healing, sudden vision changes.

Emergency if: unconsciousness, seizure, or severe dehydration.

This is general health education, not a diagnosis.`,
    bodyUr: `ذیابیطس یعنی خون میں شکر عام سے زیادہ رہنا۔ پاکستان میں ذیابیطس کی شرح خطے میں سب سے زیادہ ہے۔ جلد دیکھ بھال آنکھوں، گردوں، دل اور پیروں کی حفاظت کرتی ہے۔

روزانہ
• دوائیں/انسولین بالکل ویسے ہی لیں جیسے ڈاکٹر نے کہیں۔ کبھی چھوڑیں یا خود تبدیل نہ کریں۔
• سارا اناج (چوکر والی روٹی)، سبزیاں، دالیں؛ شکر، میٹھے مشروبات، تلی چیزوں میں کمی۔
• ڈاکٹر کی اجازت سے زیادہ تر دن 30 منٹ واک۔
• روز پیروں کا معائنہ کریں۔ کٹے پھنٹے؛ صاف اور خشک رکھیں۔

ٹارگٹ (ڈاکٹر سے تصدیق کریں)
• خالی پیٹ شکر تقریباً 80–130 mg/dL؛ HbA1c عام طور پر 7 سے کم۔

خطرہ: جلد ڈاکٹر سے رابطہ
• بار بار شکر گرنا (کانپنا، پسینہ، بے چینی)۔ فوراً گلوکوز/میٹھی چیز دیں۔
• بخار، قے، گہری تیز سانس، سانس میں پھل جیسی بو۔ شدید خطرناک حالت (کیٹواسیدیوسس) ہو سکتی ہے۔
• پاؤں کا زخم جو بھرے نہ، اچانک نظر خراب۔

ایمرجنسی اگر: بے ہوشی، دورہ، یا شدید پانی کی کمی۔

یہ عمومی صحت تعلیم ہے، تشخیص نہیں۔`,
    bodySd: `شوگري يعني رت ۾ کنڊ عام کان وڌيڪ رهڻ. پاڪستان ۾ شوگري جي شرح خطي ۾ سڀ کان وڌيڪ آهي. جلدي سنڀال اکين، گرڊن، دل ۽ پيرن جي حفاظت ڪري ٿي.

روزانه
• دوائون/انسولين بالڪل ائين وٺو جيئن ڊاڪٽر چيو. ڪڏهن نه ڇڏو يا پاڻ تبديل نه ڪريو.
• سارو اناج (چوڪر واري روٽي)، ڀاڄيون، دالَ؛ کنڊ، مٺين مشروبن، تلي شين ۾ گهٽتائي.
• ڊاڪٽر جي اجازت سان گھڻو ڪري 30 منٽ هلت.
• روز پيرن جو معائنو. ڀڃڪڙيون؛ صاف ۽ سڪل رکو.

ٽارگٽ (ڊاڪٽر سان تصديق ڪريو)
• خالي پيٽ کنڊ لڳ ڀڳ 80–130 mg/dL؛ HbA1c عام طور تي 7 کان گهٽ.

خطرا. جلدي ڊاڪٽر سان رابطو
• بار بار کنڊ گهٽجڻ (ٿرٿل، پسينو، ڦٽي). فوري گلوڪوز/مَٺي شيءِ ڏيو.
• بخار، اُلٽي، گهري تيز ساهه، ساهه ۾ ميوو جهڙي بو. سخت خطرناڪ حالت (ڪيٽو ايسڊوسس).
• پير جو زخم جيڪو نه ڀري، اوچتو نظر خراب.

ايمرجنسي جيڪڏهن: بي هوشي، دورو، يا شديد پاڻي جي گهٽتائي.

هي عام صحت تعليم آهي، تشخيص نه.`,
  },
  {
    slug: "blood-pressure", category: "blood_pressure", readMinutes: 3,
    titleEn: "High Blood Pressure: The Silent Risk",
    titleUr: "بلڈ پریشر: خاموش خطرہ",
    titleSd: "بلڊ پريشر: خاموش خطرو",
    bodyEn: `High blood pressure often has no symptoms, but over years it damages the heart, brain, kidneys and eyes. A reading of 140/90 or higher (confirmed on separate days) usually needs treatment.

LOWER IT EVERY DAY
• Cut salt: less pickles, papad, processed snacks; do not add extra salt at the table.
• Walk 30 minutes most days; lose even 4–5 kg if overweight.
• Take BP medicines daily. Never stop just because you "feel fine".
• Home BP check: rest 5 minutes, arm at heart level, note readings.

SEE A DOCTOR WITHIN A DAY IF
• BP above 180/120, or BP with headache, chest pain, blurred vision, or breathlessness.

EMERGENCY NOW IF
• Chest pressure, one-sided weakness or slurred speech (stroke signs), seizure, or unconsciousness.

This is general health education, not a diagnosis.`,
    bodyUr: `بلڈ پریشر میں اکثر کوئی علامت نہیں ہوتی، مگر سالوں میں یہ دل، دماغ، گردے اور آنکھوں کو نقصان دیتا ہے۔ 140/90 یا زیادہ (الگ الگ دنوں میں) عموماً علاج مانگتا ہے۔

روزانہ کم کریں
• نمک کم: اچار، پاپڑ، پیک شدہ سنیکس کم؛ کھانے پر اضافی نمک نہ ڈالیں۔
• زیادہ تر دن 30 منٹ واک؛ وزن زیادہ ہو تو 4–5 کلو بھی کمی فائدہ دیتی ہے۔
• BP کی دوائیں روز لیں۔ "ٹھیک محسوس ہوتا ہے" کہہ کر کبھی نہ چھوڑیں۔
• گھر پر BP: 5 منٹ آرام، بازو دل کی سطح پر، ریڈنگ لکھیں۔

ایک دن میں ڈاکٹر سے ملیں اگر
• BP ساڈھے 180/120 سے زیادہ، یا BP کے ساتھ سر درد، سینے درد، دھندلا نظر، یا سانس کی تکلیف۔

فوراً ایمرجنسی اگر
• سینے پر بوجھ، ایک طرف کی کمزوری یا تللطلف بول (فالج کی علامتیں)، دورہ، یا بے ہوشی۔

یہ عمومی صحت تعلیم ہے، تشخیص نہیں۔`,
    bodySd: `بلڊ پريشر ۾ گھڻو ڪري ڪا علامت نه ٿيندي، پر سالن ۾ اهو دل، دماغ، گرڊن ۽ اکين کي نقصان ڏئي ٿو. 140/90 يا وڌيڪ (پرتھڪ ڏينهن ۾) عام طور تي علاج گهرندو آهي.

روزانه گهٽايو
• لوڻ گهٽ: اچار، پاپڙ، پيڪ ٿيل اسنيڪس گهٽ؛ کاڌي تي اضافي لوڻ نه وجھو.
• گھڻو ڪري 30 منٽ هلت؛ وزن وڌيڪ هجي ته 4–5 ڪلو گهٽتائي به فائدو ڏئي ٿي.
• BP جون دوائون روز وٺو. "ٿيو پوندو آهي" چئي ڪڏهن نه ڇڏيو.
• گهر ۾ BP: 5 منٽ آرام، ٻانهن دل جي سطح تي، ريڊنگ لکو.

ھڪ ڏينهن ۾ ڊاڪٽر وٽ وڃو جيڪڏهن
• BP 180/120 کان وڌيڪ، يا BP سان سر درد، ککڙ درد، ڌنڌل نظر، يا ساهه جي تڪليف.

فوري ايمرجنسي جيڪڏهن
• ککڙ تي اوچتو، ھڪ پاسي جي ڪمزوري يا ڪڍڪڍي ڳالهاڻ (فالج جون علامتون)، دورو، يا بي هوشي.

هي عام صحت تعليم آهي، تشخيص نه.`,
  },
  {
    slug: "dehydration", category: "dehydration", readMinutes: 3,
    titleEn: "Dehydration and ORS: Simple Steps That Save Lives",
    titleUr: "پانی کی کمی اور ORS: آسان اقدامات جو جان بچاتے ہیں",
    titleSd: "پاڻي جي گهٽتائي ۽ ORS: سول توڙيقدم جيڪي جون بچائين",
    bodyEn: `In Pakistan's heat, and with vomiting or loose motions, the body loses water and salts fast. Children and older people dehydrate quickest.

EARLY SIGNS
• Thirst, dry mouth, less urine, dark yellow urine, tiredness.
• In babies: fewer wet diapers, crying without tears, sunken soft spot.

WHAT TO DO
• Start ORS (oral rehydration salts) early. Small sips every few minutes. One sachet in 1 litre of clean water.
• Continue light food; keep breastfeeding babies.
• Avoid sugary sodas and very salty home mixes.

EMERGENCY NOW IF
• No urine for 8+ hours, no tears when crying, eyes look sunken.
• Extreme drowsiness or floppiness (especially a child), rapid weak pulse, confusion.

Prevention: drink clean water through the day; more in heat and fever.

This is general health education, not a diagnosis.`,
    bodyUr: `پاکستان کی گرمی میں، اور قے یا دست کے دوران، جسم پانی اور نمکیات جلد کھو دیتا ہے۔ بچے اور بزرگ سب سے جلد متاثر ہوتے ہیں۔

شروعاتی علامتیں
• پیاس، خشک منہ، پیشاب کم، گہرا پیشاب، تھکاوٹ۔
• بچوں میں: گیلا ڈایپر کم، آنسوؤں کے بغیر رونا، نرم ٹکی دبنا۔

کیا کریں
• ORS جلدی شروع کریں۔ ہر چند منٹ بعد تھوڑے گھونٹ۔ ایک پیکٹ ایک لیٹر صاف پانی میں۔
• ہلکی خوراک جاری رکھیں؛ بچوں کو دودھ پلانا جاری رکھیں۔
• میٹھے سوڈا اور بہت نمکین گھریلو محلول سے پرہیز۔

فوراً ایمرجنسی اگر
• 8 گھنٹے سے زیادہ پیشاب نہ آئے، رونے پر آنسو نہ ہوں، آنکھیں دھنسی ہوں۔
• بہت زیادہ اونگھ یا کمزوری (خاص کر بچہ)، تیز کمزور نبض، بے چینی۔

بچاؤ: دن بھر صاف پانی پیتے رہیں؛ گرمی اور بخار میں مزید۔

یہ عمومی صحت تعلیم ہے، تشخیص نہیں۔`,
    bodySd: `پاڪستان جي گرميءَ ۾، ۽ اُلٽي يا پاخان جي وقت، جسم پاڻي ۽ لوڻ جلد وڃائي ٿو. ٻار ۽ وڏا ماڻهو سڀ کان جلدي متاثر ٿين ٿا.

شروعاتي علامتون
• پيار، سڪل وات، پيشاب گهٽ، ڳاڙهو پيشاب، ٿڪاوٽ.
• ٻارن ۾: ڀڄيل ڊائپر گهٽ، آنسو کان سواءِ روئڻ، نرم کوپڙي دٻڻ.

ڇا ڪجي
• ORS جلدي شروع ڪريو. هر ٿورن منٽن پوءِ ننڍا گهٽا. هڪ پيڪٽ هڪ ليٽر صاف پاڻي ۾.
• هلڪو کاڌو جاري رکو؛ ٻارن کي ماٽ ڏيڻ جاري رکو.
• مَٺيون سوڊيون ۽ تمام لوڻدار گهريلو محلول کان پاسو.

فوري ايمرجنسي جيڪڏهن
• 8 ڪلاڪن کان وڌيڪ پيشاب نه اچي، روئڻ تي آنسو نه هجن، اکيون ڌسيل هجن.
• بلڪل اونهو يا ڪمزور (خاص ڪري ٻار)، تيز ڪمزور نبض، ڦٽي.

بچاءُ: ڏينهن ۾ صاف پاڻي پيندا رهو؛ گرمي ۽ بخار ۾ وڌيڪ.

هي عام صحت تعليم آهي، تشخيص نه.`,
  },
  {
    slug: "respiratory-health", category: "respiratory", readMinutes: 3,
    titleEn: "Cough, Asthma and Clean Air",
    titleUr: "کھانسی، دمہ اور صاف ہوا",
    titleSd: "کنگ، دمو ۽ صاف هوا",
    bodyEn: `Smog, dust, smoking and cooking smoke irritate the lungs. Most coughs settle in 1–2 weeks, but some need a doctor.

PROTECT YOUR LUNGS
• Avoid smoking and second-hand smoke; use a chimney or cook outside/ventilated area.
• On smoggy days, limit outdoor exertion; masks (N95) help sensitive people.
• Asthma patients: keep the inhaler with you; use the preventer inhaler as prescribed even when feeling well.

SEE A DOCTOR IF
• Cough lasts more than 2–3 weeks (TB check may be needed), cough with blood, weight loss or night sweats.
• Wheezing that does not settle with your inhaler.

EMERGENCY NOW IF
• Breathless at rest, cannot finish a sentence, lips turn blue, or the inhaler is not helping.

This is general health education, not a diagnosis.`,
    bodyUr: `دھوئیں، مٹی، سگریٹ اور کھانے کا دھواں پھیپھڑوں کو تکلیف دیتا ہے۔ اکثر کھانسی 1–2 ہفتوں میں ٹھیک ہو جاتی ہے، مگر کچھ معاملات ڈاکٹر مانگتے ہیں۔

پھیپھڑوں کی حفاظت
• سگریٹ اور دوسروں کے سگریٹ کے دھوئیں سے پرہیز؛ چمنی یا ہوادار جگہ پر کھانا پکائیں۔
• سموگ میں باہر محنت کم کریں؛ حساس لوگ N95 ماسک لگائیں۔
• دمہ کے مریض: انہیلر ساتھ رکھیں؛ بہتر محسوس ہو تب بھی روک تھام والا انہیلر ویسے ہی لیں۔

ڈاکٹر سے ملیں اگر
• کھانسی 2–3 ہفتے سے زیادہ (TB چیک ضروری ہو سکتا ہے)، کھانسی میں خون، وزن کی کمی یا رات کا پسینہ۔
• انہیلر سے سیٹی جیسی سانس ٹھیک نہ ہو۔

فوراً ایمرجنسی اگر
• آرام پر بھی سانس تکلیف، جملہ مکمل نہ بول سکیں، ہونٹ نیلے، یا انہیلر فائدہ نہ کرے۔

یہ عمومی صحت تعلیم ہے، تشخیص نہیں۔`,
    bodySd: `ڌوئڻ، مٽي، سگريٽ ۽ کاڌي جو ڌوءُ ڦڦڙن کي تڪليف ڏئي ٿو. گھڻو ڪري کنگ 1–2 هفتن ۾ ٺيڪ ٿي ويندي آهي، پر ڪجهه معاملا ڊاڪٽر گهرن ٿا.

ڦڦڙن جي حفاظت
• سگريٽ ۽ ٻين جي سگريٽ جي ڌوئي کان پاسو؛ چمني يا هوادار جاءِ تي کاڌو پڪايو.
• سموگ ۾ ٻاهر محنت گهٽائي؛ حساس ماڻهو N95 ماسڪ لڳايو.
• دمو جا مريض: انهيلر سنگت ۾ رکو؛ ٺيڪ لڳي تہ به روڪٿام وارو انهيلر ائين وٺو.

ڊاڪٽر وٽ وڃو جيڪڏهن
• کنگ 2–3 هفتن کان وڌيڪ (TB چيڪ ٿي سگهي)، کنگ ۾ لهه، وزن گهٽتائي يا رات جو پسينو.
• انهيلر سان ساهه جي سيٽي ٺيڪ نه هجي.

فوري ايمرجنسي جيڪڏهن
• آرام تي به ساهه جي تڪليف، جملو مڪمل نه بچاري، وار نيلا، يا انهيلر ڪم نه ڪري.

هي عام صحت تعليم آهي، تشخيص نه.`,
  },
  {
    slug: "nutrition", category: "nutrition", readMinutes: 3,
    titleEn: "Everyday Nutrition on a Pakistani Budget",
    titleUr: "روزمرہ غذائیت، پاکستانی بجٹ میں",
    titleSd: "روزمره غذائيت، پاڪستاني بجٽ ۾",
    bodyEn: `Good nutrition does not need expensive foods. Simple local choices cover most needs.

BUILD EVERY PLATE
• Half: vegetables and salad (seasonal is cheapest).
• Quarter: dal, chana, lobia, eggs, chicken or fish for protein.
• Quarter: roti (try adding bran), rice or potato.

SMART LOCAL TIPS
• Curd/yogurt aids digestion and gives calcium.
• Soak and cook lentils well to reduce gas.
• Vitamin D: 15–20 minutes of sunlight helps bones.
• Children and mothers need iron-rich foods (spinach, meat, lentils) and deworming as advised.

LIMIT
• Sugary drinks, bakery items, deep-fried snacks, excess tea right after meals.

This is general health education, not a diagnosis.`,
    bodyUr: `اچھی غذائیت کے لیے مہنگی چیزیں ضروری نہیں۔ آسان مقامی انتخاب زیادہ تر ضروریات پوری کر دیتے ہیں۔

ہر پلیٹ ایسے بنائیں
• آدھی: سبزیاں اور سلاد (موسمی سب سے سستی)۔
• چوتھائی: دال، چنا، لوبیا، انڈا، مرغی یا مچھلی۔
• چوتھائی: روٹی (چوکر ملا کر)، چاول یا آلو۔

آسان مقامی مشورے
• دہی ہضم میں مدد اور کیلشیم دیتا ہے۔
• دالیں بھگا کر اچھی طرح پکائیں تاکہ گیس کم ہو۔
• وٹامن ڈی: 15–20 منٹ دھوپ ہڈیوں کے لیے فائدہ مند۔
• بچوں اور ماؤں کو آئرن والی خوراک (پالک، گوشت، دالیں) اور ڈاکٹر کے مشورے سے کیڑے مار دوائیں۔

کم کریں
• میٹھے مشروبات، بیکری اشیاء، گہری تلی چیزیں، کھانے کے فوراً بعد زیادہ چائے۔

یہ عمومی صحت تعلیم ہے، تشخیص نہیں۔`,
    bodySd: `سٺي غذائيت لاءِ مهانگيون شينون ضروري ناهن. سول مقامي چونڊون گھڻيون ضرورتون پوريون ٿو ڪري.

هر پليٽ ائين بڻايو
• اڌ: ڀاڄيون ۽ سلاد (موسمي سڀ کان سستيون).
• چوٿائي: دال، ڇڻا، لوبيا، آنو، ڪڪڙ يا مچھي.
• چوٿائي: روٽي (چوڪر وجهي)، چانور يا ٻٽاٽا.

سول مقامي مشورا
• داهي هاضمي ۾ مدد ۽ ڪيلشيم ڏئي ٿو.
• دالَ ڀُري سٺو پُوءِ پِڪايو تہ گيس گهٽجي.
• وٽامن ڊي: 15–20 منٽ ڌوپ هڏن لاءِ ڪارائتي.
• ٻارن ۽ ماءُن کي آئرن واري کاڌي (پالڪ، گوشت، دالَ) ۽ ڊاڪٽر جي مشوري سان ڪيڙا مار دوائون.

گهٽائي
• مَٺيون مشروبون، بيڪري شيون، گهري تلُون شين، کاڌي کان پوءِ فوري گھڻي چانهه.

هي عام صحت تعليم آهي، تشخيص نه.`,
  },
  {
    slug: "preventive-care", category: "preventive", readMinutes: 3,
    titleEn: "Preventive Care Checklist for Your Family",
    titleUr: "اپنے خاندان کے لیے بچاؤ کی چیک لسٹ",
    titleSd: "پنهنجي خاندان لاءِ بچاءَ جي چيڪ لسٽ",
    bodyEn: `A few routine steps prevent the most common serious illnesses.

VACCINES (free at government EPI centres)
• Children: complete the EPI schedule (BCG, polio, measles, etc.) on time.
• Annual flu vaccine for elderly and chronic patients, as advised.
• Tetanus booster after injuries when advised.

HYGIENE & SAFE WATER
• Handwash with soap before eating and after toilet.
• Drink boiled, filtered or bottled water; store in clean covered pots.

CHECK-UPS
• BP yearly from age 18; sugar test as advised (earlier if overweight or family history).
• Pregnant mothers: regular antenatal visits, iron/folic acid, tetanus doses.
• Know your family's chronic conditions and keep records in VitalSense.

This is general health education, not a diagnosis.`,
    bodyUr: `کچھ معمول کے اقدامات سب سے عام سنگین بیماریوں سے بچاتے ہیں۔

ویکسین (سرکاری EPI مرکزوں پر مفت)
• بچوں: EPI شیڈول (BCG، پولیو، خسرہ وغیرہ) وقت پر مکمل کروائیں۔
• بزرگ اور دائمی مریضوں کے لیے سالانہ فلو ویکسین، ڈاکٹر کے مشورے سے۔
• زخموں پر ٹیٹنس بوسٹر، مشورے پر۔

صفائی اور صاف پانی
• کھانے سے پہلے اور ٹائلٹ کے بعد صابن سے ہاتھ دھوئیں۔
• ابلا، فلٹر یا بوتل کا پانی پیئیں؛ صاف ڈھکے برتنوں میں رکھیں۔

چیک اپ
• 18 سال سے سالانہ BP؛ ڈاکٹر کے مشورے سے شوگر ٹیسٹ (وزن زیادہ یا خاندانی تاریخ ہو تو جلد)۔
• حاملہ مائیں: باقاعدہ چیک اپ، آئرن/فولک ایسڈ، ٹیٹنس خوراک۔
• خاندان کی دائمی بیماریاں جانچیں اور ریکارڈ ویٹل سینس میں رکھیں۔

یہ عمومی صحت تعلیم ہے، تشخیص نہیں۔`,
    bodySd: `ٿورڙا معمولي قدم سڀ کان عام سخت بيمارين کان بچائين ٿا.

ويڪسين (سرڪاري EPI مرڪزن تي مفت)
• ٻارن: EPI شيڊول (BCG، پوليو، خسڪ وغيره) وقت تي مڪمل ڪرايو.
• وڏڙن ۽ دائمي مريضن لاءِ ساليانو فلو ويڪسين، ڊاڪٽر جي مشوري سان.
• زخمن تي ٽيٽنس بواسٽر، مشوري سان.

صفائي ۽ صاف پاڻي
• کائڻ کان اڳ ۽ ٽائليٽ کان پوءِ صابن سان هٿ ڌوءُ.
• ابڙيل، فلٽر يا بوتل جو پاڻي پيارجو؛ صاف ڍڪيل ٿانوَن ۾ رکو.

چيڪ اپ
• 18 سالن کان ساليانو BP؛ ڊاڪٽر جي مشوري سان شوگر ٽيسٽ (وزن وڌيڪ يا خانداني تاريخ هجي تہ جلدي).
• حاملہ مائٽون: باقاعده چيڪ اپ، آئرن/فولڪ ايسڊ، ٽيٽنس خوراڪ.
• خاندان جون دائمي بيماريون سڃاڻو ۽ رڪارڊ سهت ساٿي ۾ رکو.

هي عام صحت تعليم آهي، تشخيص نه.`,
  },
];
