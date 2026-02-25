import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Knowledge chunks extracted from literature - sources removed per requirements
const knowledgeChunks = [
  // Cycle phases and energy
  {
    content: "Cykl menstruacyjny składa się z czterech faz, z których każda niesie inny rodzaj energii — twórczą, seksualną, duchową i emocjonalną. Każda faza to dar, który pozwala kobiecie na comiesięczną odnowę i manifestowanie siebie.",
    category: "cycle_phases",
    tags: ["cykl", "fazy", "energia", "odnowa"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "Faza przedowulacyjna sprzyja działaniom społecznym i twórczym, podczas gdy faza lutealna to czas refleksji i odpoczynku. Planowanie aktywności zgodnie z fazą cyklu pozwala żyć bardziej harmonijnie.",
    category: "cycle_phases",
    tags: ["planowanie", "aktywność", "harmonia"],
    phase_relevance: ["emergence", "expression", "integration"]
  },
  {
    content: "Współczesnym kobietom brakuje często kontaktu z rytmem natury. Świadome śledzenie cyklu to powrót do pierwotnej mocy żeńskiej i korzeni kobiecej mądrości.",
    category: "feminine_wisdom",
    tags: ["natura", "rytm", "moc", "mądrość"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "Fazy energii — od przypływów kreatywności po momenty wycofania się — odzwierciedlają naturalny rytm życia i mogą być źródłem siły, nie słabości.",
    category: "cycle_phases",
    tags: ["energia", "kreatywność", "wycofanie", "siła"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  
  // Menstruation as initiation
  {
    content: "Menstruacja jest rytuałem przejścia: każda miesiączka symbolizuje 'śmierć' starego ja i narodziny silniejszej, bardziej świadomej wersji siebie.",
    category: "menstruation",
    tags: ["rytuał", "przejście", "transformacja", "świadomość"],
    phase_relevance: ["rest"]
  },
  {
    content: "Przez fazę menstruacji kobieta 'zrzuca skórę' starego ego. To wymaga odwagi i konfrontacji z własnymi słabościami — to początek procesu uzdrawiania i przemiany.",
    category: "menstruation",
    tags: ["transformacja", "odwaga", "uzdrawianie"],
    phase_relevance: ["rest"]
  },
  {
    content: "Lata menstruacyjne to seria małych inicjacji: każda faza cyklu uczy czegoś nowego o sobie, pomagając kobiecie odkrywać swoje życiowe powołanie i potencjał.",
    category: "cycle_phases",
    tags: ["inicjacja", "nauka", "powołanie", "potencjał"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "'Dzika moc' to wrodzona inteligencja życiowa, powołanie każdej kobiety — nieustanny proces rozwoju od pokwitania do późnej starości.",
    category: "feminine_wisdom",
    tags: ["dzika moc", "inteligencja", "rozwój"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "Regularny kontakt z cyklem pomaga stopniowo przejść od świadomości skoncentrowanej na własnym ego do poczucia przynależności do większej całości.",
    category: "cycle_phases",
    tags: ["świadomość", "ego", "przynależność", "całość"],
    phase_relevance: ["rest", "integration"]
  },
  {
    content: "Każde wyzwanie związane z cyklem — ból, zmęczenie, zmiany nastroju — jest okazją do rozwoju. Dzięki nim kobieta staje się odważniejsza i bardziej dojrzała.",
    category: "cycle_phases",
    tags: ["wyzwania", "ból", "zmęczenie", "rozwój", "dojrzałość"],
    phase_relevance: ["rest", "integration"]
  },
  
  // Body wisdom
  {
    content: "Kobiece ciało ma wrodzoną mądrość: ciało, umysł i duch współgrają. Pozytywne nastawienie sprzyja zdrowiu, a myśli i emocje mają konkretny wpływ na organy.",
    category: "body_wisdom",
    tags: ["ciało", "mądrość", "zdrowie", "emocje"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "Intuicja dotycząca własnych dolegliwości jest równie ważna jak opinia lekarza. Warto traktować swoje ciało holistycznie i słuchać jego sygnałów.",
    category: "body_wisdom",
    tags: ["intuicja", "holistyczne", "sygnały"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "Procesy fizjologiczne — menstruacja, ciąża, menopauza — są naturalne i znaczące. Każda faza życia to okazja do wewnętrznego rozwoju.",
    category: "body_wisdom",
    tags: ["fizjologia", "menstruacja", "rozwój"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "Akceptacja własnej seksualności i przyjemności jako naturalnych elementów życia jest ważna. Brak ekspresji seksualnej i radości może manifestować się w dolegliwościach.",
    category: "sexuality",
    tags: ["seksualność", "przyjemność", "ekspresja", "radość"],
    phase_relevance: ["expression", "emergence"]
  },
  {
    content: "Objawy chorobowe często niosą ze sobą psychologiczne lub duchowe przesłania. Zrozumienie tych komunikatów pomaga w uzdrawianiu.",
    category: "body_wisdom",
    tags: ["objawy", "przesłania", "uzdrawianie"],
    phase_relevance: ["rest", "integration"]
  },
  {
    content: "Zmiany hormonalne determinują nastrój i energię — świadomość tego pozwala planować zadania zgodnie z fazą cyklu.",
    category: "hormones",
    tags: ["hormony", "nastrój", "energia", "planowanie"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "Menstruację można traktować jako fizyczny detoks organizmu: krwawienie oczyszcza ciało i wspiera odnowę tkanek.",
    category: "menstruation",
    tags: ["detoks", "oczyszczenie", "odnowa"],
    phase_relevance: ["rest"]
  },
  {
    content: "Aktywność fizyczna i twórcza — bieganie, taniec, śpiew — są formami ekspresji mądrości ciała, pomagają uwolnić energię i wspierają zdrowie.",
    category: "body_wisdom",
    tags: ["ruch", "taniec", "ekspresja", "zdrowie"],
    phase_relevance: ["emergence", "expression"]
  },
  {
    content: "Poczucie humoru, zabawa i bliskość są uzdrawiającymi praktykami, wzmacniającymi odporność organizmu. Radość życia i celebracja są ważne.",
    category: "wellbeing",
    tags: ["radość", "zabawa", "bliskość", "odporność"],
    phase_relevance: ["emergence", "expression"]
  },
  
  // Wild Woman archetype
  {
    content: "Każda kobieta nosi w sobie archetyp Dzikiej Kobiety — intuicyjną, twórczą część swojej natury, którą współczesne społeczeństwo często tłumi.",
    category: "wild_woman",
    tags: ["archetyp", "dzika kobieta", "intuicja", "twórczość"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "Dzika Kobieta to źródło głębokiej wewnętrznej mądrości: instynktownie wie, kiedy pozostać w danej sytuacji, a kiedy odejść, oraz jak godzić życie z cyklami natury.",
    category: "wild_woman",
    tags: ["mądrość", "instynkt", "granice", "natura"],
    phase_relevance: ["integration", "rest"]
  },
  {
    content: "Ze stłumionych fragmentów siebie można 'znów narodzić' — odradzanie wewnętrznej siły jest możliwe nawet po długim okresie odcięcia od swojej natury.",
    category: "wild_woman",
    tags: ["odrodzenie", "siła", "transformacja"],
    phase_relevance: ["rest", "emergence"]
  },
  {
    content: "Brak kontaktu z dziką stroną kobiecości prowadzi do poczucia pustki, depresji i życia z przygaszonym ogniem. Przywrócenie tej wewnętrznej mocy przywraca radość i pełnię istnienia.",
    category: "wild_woman",
    tags: ["pustka", "depresja", "moc", "radość"],
    phase_relevance: ["rest", "integration"]
  },
  {
    content: "Dzika Kobieta jest nauczycielem i uzdrowicielem: pomaga kobiecie działać pełną piersią, spontanicznie i autentycznie, czerpiąc siłę życiową z pasji i doświadczeń.",
    category: "wild_woman",
    tags: ["nauczyciel", "uzdrowiciel", "autentyczność", "pasja"],
    phase_relevance: ["expression", "emergence"]
  },
  {
    content: "Baśnie i mity służą jako mapy drogowe do wewnętrznego uzdrowienia — uczą odważnego wyrażania siebie i przekształcania starych ran w motywację do twórczości.",
    category: "wild_woman",
    tags: ["baśnie", "mity", "uzdrawianie", "twórczość"],
    phase_relevance: ["rest", "integration"]
  },
  {
    content: "Więź z innymi kobietami oraz dzielenie się historiami to lekarstwo na stłumioną duszę i sposób na odzyskanie własnej mocy.",
    category: "sisterhood",
    tags: ["więź", "kobiety", "historie", "moc"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "Akceptacja wewnętrznej dzikości — instynktu, seksualności, kreatywności — jest kluczem do pełnego życia. To odrzucenie konformizmu i podporządkowania się tylko logice.",
    category: "wild_woman",
    tags: ["dzikość", "instynkt", "seksualność", "kreatywność"],
    phase_relevance: ["expression", "integration"]
  },
  {
    content: "W każdej kobiecie tkwi naturalny przewodnik zdolny przetrwać najtrudniejsze chwile — ponowne obudzenie tej siły umożliwia autentyczne życie i twórczy rozkwit.",
    category: "wild_woman",
    tags: ["przewodnik", "siła", "autentyczność", "rozkwit"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  
  // Red Tent - sisterhood
  {
    content: "Kobiety mogą tworzyć wspólną przestrzeń odpoczynku i wsparcia podczas menstruacji — symbolizuje to wzajemną solidarność i przekazywanie wiedzy młodszym pokoleniom.",
    category: "sisterhood",
    tags: ["wspólnota", "odpoczynek", "wsparcie", "solidarność"],
    phase_relevance: ["rest"]
  },
  {
    content: "Miesiączka i poród są świętymi przejściami: matki i siostry mogą świętować nowe życie lub odpoczynek po trudach, dzieląc się opowieściami i duchową siłą.",
    category: "menstruation",
    tags: ["przejście", "świętowanie", "wspólnota"],
    phase_relevance: ["rest"]
  },
  {
    content: "Przekazywanie historii i tradycji przez pokolenia wzmacnia tożsamość i odwagę. Relacje międzypokoleniowe mają kluczowe znaczenie.",
    category: "sisterhood",
    tags: ["historie", "tradycja", "tożsamość", "pokolenia"],
    phase_relevance: ["rest", "integration"]
  },
  {
    content: "Kobiece życie zawsze miało wielką wartość, a głos kobiet powinien być słyszalny. Wzmacnianie solidarności i opowiadanie swoich historii jest ważne.",
    category: "sisterhood",
    tags: ["wartość", "głos", "solidarność", "historie"],
    phase_relevance: ["expression", "integration"]
  },
  {
    content: "Współczesne kobiety mogą tworzyć między sobą własne przestrzenie wzajemnej pomocy, edukacji i celebracji kobiecości — to budowanie 'klubu wsparcia'.",
    category: "sisterhood",
    tags: ["wsparcie", "edukacja", "celebracja", "wspólnota"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  
  // Womb Wisdom
  {
    content: "Łono nie jest tylko organem reprodukcyjnym. Jest centrum pamięci somatycznej, emocjonalnej i relacyjnej kobiety — obszarem miednicy, centrum ciężkości ciała, miejscem integracji emocji, instynktu i granic.",
    category: "womb_wisdom",
    tags: ["łono", "miednica", "pamięć", "emocje", "granice"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "Praca z łonem jest w większości somatyczna, nie intelektualna. Działa poprzez odczuwanie, napięcie, rozluźnienie, impulsy ciała i reakcje trzewne — nie przez analizę.",
    category: "womb_wisdom",
    tags: ["somatyka", "odczuwanie", "ciało", "impulsy"],
    phase_relevance: ["rest", "integration"]
  },
  {
    content: "Łono reaguje szybciej niż umysł. Napięcie, ciężar lub skurcz często sygnalizują przekroczenie granicy zanim pojawi się myśl.",
    category: "womb_wisdom",
    tags: ["łono", "reakcja", "granice", "napięcie"],
    phase_relevance: ["integration", "rest"]
  },
  {
    content: "Wiele kobiet funkcjonuje 'od pasa w górę'. Odcięcie od łona sprzyja nadadaptacji, braku granic i chronicznemu zmęczeniu.",
    category: "womb_wisdom",
    tags: ["odcięcie", "granice", "zmęczenie", "adaptacja"],
    phase_relevance: ["rest", "integration"]
  },
  {
    content: "Łono przechowuje pamięć relacyjną: doświadczenia relacji intymnych, porodów, strat i naruszeń mogą być przechowywane w ciele jako napięcie lub brak czucia.",
    category: "womb_wisdom",
    tags: ["pamięć", "relacje", "napięcie", "ciało"],
    phase_relevance: ["rest", "integration"]
  },
  {
    content: "Brak czucia w obszarze miednicy często jest mechanizmem obronnym, nie neutralnym stanem. Znieczulenie to nie brak problemu.",
    category: "womb_wisdom",
    tags: ["znieczulenie", "obrona", "miednica"],
    phase_relevance: ["rest", "integration"]
  },
  {
    content: "Cykliczność aktywuje łono — zmiany hormonalne zwiększają lub zmniejszają dostęp do sygnałów z łona w różnych fazach cyklu.",
    category: "womb_wisdom",
    tags: ["cykliczność", "hormony", "sygnały"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "W fazie odpoczynku łatwiej odczuć sygnały z ciała, jeśli jest na to przestrzeń. Odpoczynek to zejście świadomości do łona.",
    category: "womb_wisdom",
    tags: ["odpoczynek", "sygnały", "świadomość"],
    phase_relevance: ["rest"]
  },
  {
    content: "W fazie integracji impulsy z łona są często wyraźniejsze, ostrzejsze, mniej 'ugrzecznione'. Integracja to prawda z łona.",
    category: "womb_wisdom",
    tags: ["integracja", "impulsy", "prawda"],
    phase_relevance: ["integration"]
  },
  {
    content: "Zdrowe granice są odczuwane, nie tylko ustalane umysłowo. Łono pomaga je rozpoznać.",
    category: "womb_wisdom",
    tags: ["granice", "odczuwanie", "ciało"],
    phase_relevance: ["integration", "rest"]
  },
  {
    content: "Ból menstruacyjny bywa wzmacniany przez tłumione emocje, brak odpoczynku i brak zgody na wycofanie. Nie oznacza to 'wymyślania' bólu — ból jako komunikat.",
    category: "womb_wisdom",
    tags: ["ból", "emocje", "odpoczynek", "komunikat"],
    phase_relevance: ["rest"]
  },
  {
    content: "Gdy kobieta czuje się bezpiecznie, obszar miednicy naturalnie się rozluźnia, co obniża napięcie w całym ciele. Łono jako miejsce regeneracji.",
    category: "womb_wisdom",
    tags: ["bezpieczeństwo", "rozluźnienie", "regeneracja"],
    phase_relevance: ["rest", "emergence"]
  },
  {
    content: "Seksualność nie równa się wydajność. Womb wisdom oddziela seksualność od obowiązku, performansu i oczekiwań.",
    category: "sexuality",
    tags: ["seksualność", "wydajność", "oczekiwania"],
    phase_relevance: ["expression", "emergence"]
  },
  {
    content: "Delikatna, niezadaniowa przyjemność reguluje napięcie w miednicy i emocjach. Przyjemność jako regulator układu nerwowego.",
    category: "womb_wisdom",
    tags: ["przyjemność", "regulacja", "napięcie"],
    phase_relevance: ["emergence", "expression"]
  },
  {
    content: "Trauma jest często 'niema' — to, czego nie da się opowiedzieć, bywa zapisane w ciele.",
    category: "womb_wisdom",
    tags: ["trauma", "ciało", "pamięć"],
    phase_relevance: ["rest", "integration"]
  },
  {
    content: "Powrót do łona nie jest 'cofaniem się'. To powrót do centrum orientacji, nie regres.",
    category: "womb_wisdom",
    tags: ["powrót", "centrum", "orientacja"],
    phase_relevance: ["rest", "integration"]
  },
  {
    content: "Duże decyzje często 'czują się' dobrze lub źle w ciele, zanim pojawi się racjonalne uzasadnienie. Łono i decyzje życiowe.",
    category: "womb_wisdom",
    tags: ["decyzje", "ciało", "intuicja"],
    phase_relevance: ["integration", "rest"]
  },
  {
    content: "Każda faza cyklu oferuje inny dostęp do tej samej wewnętrznej inteligencji. Cykl jako dialog z łonem.",
    category: "womb_wisdom",
    tags: ["cykl", "dialog", "inteligencja"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "W fazie wyłonienia ciało częściej wysyła sygnały 'chcę', 'interesuje mnie'. Wyłonienie to ciekawość ciała.",
    category: "womb_wisdom",
    tags: ["wyłonienie", "ciekawość", "sygnały"],
    phase_relevance: ["emergence"]
  },
  {
    content: "W fazie ekspresji kobieta 'jest w ciele', nie tylko w głowie. Ekspresja to ucieleśniona obecność.",
    category: "womb_wisdom",
    tags: ["ekspresja", "ciało", "obecność"],
    phase_relevance: ["expression"]
  },
  {
    content: "Łono pomaga odróżnić, co jest naprawdę zgodne, a co tylko 'do zniesienia'. Integracja to selekcja.",
    category: "womb_wisdom",
    tags: ["integracja", "selekcja", "zgodność"],
    phase_relevance: ["integration"]
  },
  {
    content: "Kulturowy wstyd wokół menstruacji i seksualności osłabia dostęp do wewnętrznej inteligencji. Wstyd odcina od łona.",
    category: "womb_wisdom",
    tags: ["wstyd", "kultura", "menstruacja", "seksualność"],
    phase_relevance: ["rest", "integration"]
  },
  {
    content: "Łono nie potrzebuje naprawy. Potrzebuje uwagi i bezpieczeństwa.",
    category: "womb_wisdom",
    tags: ["uwaga", "bezpieczeństwo", "akceptacja"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "Słuchanie ciała to nie zarządzanie nim. Uwaga nie równa się kontrola.",
    category: "womb_wisdom",
    tags: ["słuchanie", "ciało", "kontrola"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "Zaufanie do łona buduje się stopniowo. Często najpierw pojawia się niepewność, potem subtelne sygnały, dopiero później klarowność.",
    category: "womb_wisdom",
    tags: ["zaufanie", "proces", "sygnały"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  },
  {
    content: "Ciało mówi ciszej niż myśli. Dlatego łatwo je zagłuszyć.",
    category: "womb_wisdom",
    tags: ["ciało", "myśli", "cisza"],
    phase_relevance: ["rest", "integration"]
  },
  {
    content: "Kobieca mądrość jest ucieleśniona. Nie pochodzi z teorii, lecz z doświadczenia.",
    category: "feminine_wisdom",
    tags: ["mądrość", "ciało", "doświadczenie"],
    phase_relevance: ["rest", "emergence", "expression", "integration"]
  }
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Clear existing knowledge
    await supabase.from('knowledge_base').delete().neq('id', '00000000-0000-0000-0000-000000000000');

    // Insert all knowledge chunks
    const { data, error } = await supabase
      .from('knowledge_base')
      .insert(knowledgeChunks)
      .select();

    if (error) throw error;

    console.log(`Seeded ${data.length} knowledge chunks`);

    return new Response(
      JSON.stringify({ success: true, count: data.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Seed knowledge error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
