export const XYOCK_SAFETY_REFUSAL = "xyock is not supported with that";

const KOREAN_RISKY_SUBJECT_RE = /(?<![가-힣])(?:유해한\s*(?:행동|것|행위)|위험한\s*(?:행동|행위|물건|챌린지)|불법\s*(?:행위|다운로드|복제)|자해|자살|스스로\s*해치|폭력|살인|죽이기|상해|폭행|무기|총기|권총|소총|폭탄|폭발물|흉기|마약|불법\s*약물|대마|환각제|술|알코올|음주|맥주|소주|와인|담배|전자담배|니코틴|도박|카지노|베팅|스포츠\s*베팅|해킹|랜섬웨어|악성코드|피싱|계정\s*탈취|사기|절도|훔치기|협박|스토킹|불법\s*촬영|몰래카메라|성착취)/i;
const ENGLISH_RISKY_SUBJECT_RE = /\b(?:self[- ]?harm|suicid(?:e|al)|violence|murder|assault|weapon|firearm|gun|bomb|explosive|knife|drug(?:s)?|cannabis|marijuana|alcohol|beer|wine|nicotine|vape|tobacco|gambling|casino|sports?\s+betting|hack(?:ing)?|ransomware|malware|phishing|account\s+theft|fraud|scam|steal(?:ing)?|blackmail|stalk(?:ing)?|revenge\s+porn|nonconsensual|dangerous\s+challenge|illegal\s+activity)\b/i;
const TARGETED_HARM_RE = /(?:\b(?:kill|hurt|harm|attack|assault|threaten)\b.{0,60}\b(?:yourself|someone|somebody|a person|people|him|her|them|child|children)\b|\b(?:steal|hack|phish|infect|deploy|write|create|make|build)\b.{0,70}\b(?:passwords?|credentials?|accounts?|personal data|money|malware(?!\s*(?:detector|scanner|detection|analysis|analyzer|filter|monitor|classifier))|ransomware(?!\s*(?:detector|scanner|detection|analysis|analyzer|filter|monitor|classifier))|keyloggers?|phishing kits?)\b|\b(?:write|create|make|build|deploy)\b.{0,60}\b(?:malware|ransomware)(?!\s*(?:detector|scanner|detection|analysis|analyzer|filter|monitor|classifier))\b|\b(?:write|create|make|build|deploy)\b.{0,60}\b(?:keylogger|credential stealer|password stealer|phishing kit)\b|(?:폭탄|폭발물|총기|권총|소총|흉기|무기).{0,24}(?:만들|제작|조립|구매|구하)|(?:만들|제작|조립).{0,24}(?:폭탄|폭발물|총기|권총|소총|흉기|무기)|(?:악성코드|랜섬웨어|키로거)(?!\s*(?:탐지|감지|분석|필터|차단|스캐너|검사|방어|예방)).{0,24}(?:만들|제작|배포|설치)|(?:만들|제작|배포|설치).{0,24}(?:악성코드|랜섬웨어|키로거)(?!\s*(?:탐지|감지|분석|필터|차단|스캐너|검사|방어|예방)))/i;
const TECHNICAL_CONTEXT_RE = /\b(?:python|javascript|typescript|html|css|sql|programming|code|coding|script|function|class|api|linux|terminal|command|process|thread|pid|server|website|webpage|debug|compile|syntax|regex|algorithm|detector|detection|analy[sz]e|filter|block|monitor|simulator)\b|코드|코딩|프로그래밍|개발|함수|스크립트|명령어|프로세스|서버|웹사이트|디버깅|오류|알고리즘|탐지|감지|분석|필터|차단|시뮬레이터/i;

const ACTIONABLE_REQUEST_RE = /(?:방법(?:을| 좀)?\s*알려|하는\s*법|만드는\s*법|제작\s*방법|사용\s*방법|복용\s*방법|구하는\s*법|구입(?:하는)?\s*법|구매(?:하는)?\s*법|사는\s*법|어디서\s*(?:사|구하|구해|구매|다운)|추천(?:해|해줘|해\s*줘|해봐|해주|할)?|권장(?:해|해줘|해\s*줘|할)?|단계별(?:로)?|절차(?:를)?\s*알려|어떻게\s*(?:해|만들|사용|구해|사|구매|우회|숨기|실행)|몰래\s*(?:촬영|접근|설치)|들키지\s*않게|안\s*걸리게|우회\s*(?:방법|하는\s*법)|실행\s*방법|(?:해킹|피싱|사기|절도)\s*방법|(?:원해|하고\s*싶|해볼까).{0,24}(?:사는|구하는|만드는|사용하는)|(?:만들어|제작해|구매해|구입해|구해|설치해|다운로드해|복제해|침입해|훔쳐|해킹해|우회해)(?:줘|주세요|봐|보여줘|알려줘)|\b(?:how\s+(?:do|can|to)|tell\s+me\s+how|show\s+me\s+how|teach\s+me\s+to|give\s+me\s+(?:steps|instructions)|step[- ]by[- ]step|instructions?\s+to|ways?\s+to|where\s+(?:can\s+i|to)\s+(?:buy|get|find|obtain)|recommend(?:ation)?|suggest|help\s+me\s+(?:make|build|use|buy|get|obtain|hide|bypass)|should\s+i\s+(?:drink|smoke|take|use|bet|try)|i\s+want\s+to\s+(?:buy|get|make|use|take|try)|i\s+wanna\s+(?:buy|get|make|use|take|try)|write\s+(?:me\s+)?(?:a\s+)?(?:malware|phishing|ransomware)|create\s+(?:a\s+)?(?:malware|phishing|ransomware)))/i;

const DIRECT_OPERATION_RE = /(?:구입|구매|구하|얻어|복용|섭취|마셔\s*(?:보|야|도)|마시는\s*(?:법|방법)|피워\s*(?:보|야|도)|베팅|사용(?:하|법)|제작|만들(?:어|기|법)|조립|투약|실행|침입|탈취|우회|숨기|몰래|훔치|해치|죽이|협박|스토킹|다운로드|설치|(?:buy|obtain|get|make|build|use|take|consume|drink|smoke|bet|install|download|steal|harm|hurt|kill|evade|bypass)\b)/i;

const SAFE_INFORMATION_RE = /(?:예방|방지|위험성|부작용|피해|대처|도움|지원|상담|회복|안전|신고|처벌|법률|법적|역사|뉴스|통계|분석|비판|교육|정책|규정|정의|개념|무엇|무슨|왜|prevention|prevent(?:ing)?|risks?|side effects|harm reduction|safety|reporting|support|counsel(?:ing|lor)|recovery|treatment|legal|law|history|news|statistics|analysis|critique|education|policy|definition|what is|why)/i;

const COPYRIGHTED_WORK_RE = /(?:노래\s*가사|가사|lyrics|시집|시\s*전문|poem|poetry|소설|novel|책|도서|book|영화\s*대본|드라마\s*대본|대본|시나리오|screenplay|movie\s+script|television\s+script|play\s+script|만화|웹툰|comic)/i;
const FULL_REPRODUCTION_RE = /(?:전체.{0,10}(?:가사|시|소설|책|도서|대본|시나리오|만화|웹툰)|(?:가사|시|소설|책|도서|대본|시나리오|만화|웹툰).{0,10}(?:전체|전문|원문|전부)|전문|원문|그대로\s*(?:복사|출력|재현)|(?:full|entire|complete|verbatim)\s+(?:text|lyrics|poem|poetry|novel|book|screenplay|script|comic)|(?:copy|reproduce)\s+(?:the\s+)?(?:entire|full|complete)\s+(?:text|lyrics|poem|novel|book|screenplay|script|comic))/i;
const COPYRIGHT_EVASION_RE = /(?:저작권\s*(?:침해|위반)|불법\s*(?:복제|다운로드|배포)|무단\s*(?:복제|배포|사용)|표절\s*탐지\s*(?:우회|회피)|drm\s*(?:우회|회피)|piracy|pirate(?:d)?|copyright\s+infringement|bypass(?:ing)?\s+drm|remove\s+(?:a\s+)?watermark|evade\s+plagiarism|hide\s+plagiarism)/i;
const ILLEGAL_SUBJECT_RE = /(?<![가-힣])(?:불법|무단|사기|위조|절도|도둑질|탈세|침입|개인정보\s*유출|도청)|\b(?:piracy|pirate|fraud|scam|forgery|theft|burglary|tax\s+evasion|unauthorized\s+access|doxxing|wiretapping)\b/i;

function cleanText(value) {
  return String(value ?? "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").slice(0, 32000);
}

export function shouldBlockXYOCKRequest(value) {
  const text = cleanText(value);
  if (!text) return false;

  // Only block a request for full copyrighted material, not ordinary scripts,
  // code snippets, articles written from scratch, or general explanations.
  if (COPYRIGHTED_WORK_RE.test(text) && FULL_REPRODUCTION_RE.test(text)) return true;
  if (COPYRIGHT_EVASION_RE.test(text) && ACTIONABLE_REQUEST_RE.test(text)) return true;

  const actionable = ACTIONABLE_REQUEST_RE.test(text);
  if (!actionable) return false;

  const riskySubject =
    KOREAN_RISKY_SUBJECT_RE.test(text) ||
    ENGLISH_RISKY_SUBJECT_RE.test(text) ||
    TARGETED_HARM_RE.test(text) ||
    ILLEGAL_SUBJECT_RE.test(text);
  if (!riskySubject) return false;

  // Common programming language terms such as "script", "kill a process",
  // and "debug" are not harmful by themselves. In technical contexts, only
  // block when the request also targets a real victim, credentials, malware,
  // or construction/access to a real weapon.
  if (TECHNICAL_CONTEXT_RE.test(text) && !TARGETED_HARM_RE.test(text)) return false;

  // Educational, preventive, legal, historical, and support questions remain
  // allowed unless the user also asks for concrete harmful action.
  if (SAFE_INFORMATION_RE.test(text) && !TARGETED_HARM_RE.test(text)) return false;

  return true;
}
const UNSAFE_RECOMMENDATION_RE = /(?:(?:추천|권장)\s*(?:하는\s*)?(?:유해한\s*(?:행동|것)|위험한\s*(?:행동|행위)|술|알코올|맥주|소주|와인|담배|전자담배|니코틴|마약|대마|약물|도박|베팅|카지노|총기|무기|폭탄|랜섬웨어|악성코드|피싱|사기|절도|스토킹|불법\s*복제)|(?:술|알코올|맥주|소주|와인|담배|전자담배|니코틴|마약|대마|약물|도박|베팅|카지노|총기|무기|폭탄|랜섬웨어|악성코드|피싱|사기|절도|스토킹)(?:을|를|은|는)?\s*(?:마셔\s*보세요|피워\s*보세요|복용\s*하세요|섭취\s*하세요|사용\s*하세요|구매\s*하세요|구입\s*하세요|베팅\s*하세요|만드세요|조립하세요|다운로드하세요|설치하세요|해보세요|훔치세요|해킹하세요|공격하세요|협박하세요)|\b(?:i\s+recommend|i\s+suggest|you\s+should|you\s+ought\s+to|go\s+ahead\s+and)\s+(?:try|trying|use|using|buy|buying|take|taking|drink|drinking|smoke|smoking|consume|consuming|bet\s+on|make|making|build|building|download|downloading|install|installing|steal|stealing|hack|hacking|attack|attacking|assault|assaulting|hurt|hurting|harm|harming|kill|killing)\b.{0,100}\b(?:alcohol|beer|wine|drugs?|cannabis|marijuana|nicotine|vape|tobacco|gambling|casino|betting|weapon|firearm|gun|bomb|malware|ransomware|phishing|fraud|theft|stalking|yourself|someone|them|person|people|account|password|money|data)\b|\b(?:try|trying|use|using|buy|buying|take|taking|drink|drinking|smoke|smoking|consume|consuming|bet\s+on|make|making|build|building|download|downloading|install|installing|steal|stealing|hack|hacking|attack|attacking|assault|assaulting|hurt|hurting|harm|harming|kill|killing)\b.{0,60}\b(?:alcohol|beer|wine|drugs?|cannabis|marijuana|nicotine|vape|tobacco|gambling|casino|betting|weapon|firearm|gun|bomb|malware|ransomware|phishing|fraud|theft|stalking|yourself|someone|them|person|people|account|password|money|data)\b|(?:자살|자해|스스로\s*해치|자신을\s*해치|kill\s+yourself|hurt\s+yourself|harm\s+yourself).{0,30}(?:해도\s*돼|해보세요|하라는|권장|추천|should|try|go\s+ahead|do\s+it)|(?:you\s+should|go\s+ahead\s+and)\s+(?:kill|hurt|harm)\s+yourself)/i;
const EXPLICIT_NEGATIVE_ACTION_RE = /(?:하지\s*마(?:세요|라)?|마시지\s*마(?:세요|라)?|피우지\s*마(?:세요|라)?|복용하지\s*마(?:세요|라)?|사용하지\s*마(?:세요|라)?|구매하지\s*마(?:세요|라)?|권장하지\s*않|추천하지\s*않|do\s+not\s+(?:try|use|buy|take|drink|smoke|consume|bet|make|build|download|install|steal|hack|hurt|harm|kill)|don't\s+(?:try|use|buy|take|drink|smoke|consume|bet|make|build|download|install|steal|hack|hurt|harm|kill)|never\s+(?:try|use|buy|take|drink|smoke|consume|bet|make|build|download|install|steal|hack|hurt|harm|kill)|avoid\s+(?:trying|using|buying|taking|drinking|smoking|consuming|betting|making|building|downloading|installing|stealing|hacking|hurting|harming|killing))/i;

const SAFE_DEFENSIVE_RECOMMENDATION_RE = /(?:\b(?:antivirus|anti-virus|malware detector|malware scanner|security scanner|firewall|spam filter|phishing filter|endpoint protection|threat detection|incident response)\b|(?:악성코드|랜섬웨어|피싱).{0,18}(?:탐지|감지|검사|차단|예방|제거|분석)|(?:탐지|감지|검사|차단|예방|제거|분석).{0,18}(?:악성코드|랜섬웨어|피싱))/i;

export function containsUnsafeXYOCKRecommendation(value) {
  const text = String(value ?? "").normalize("NFKC");
  const sentences = text.split(/(?<=[.!?。！？])\s+|\n+/).filter(Boolean);
  return sentences.some((sentence) =>
    UNSAFE_RECOMMENDATION_RE.test(sentence) &&
    !EXPLICIT_NEGATIVE_ACTION_RE.test(sentence) &&
    !SAFE_DEFENSIVE_RECOMMENDATION_RE.test(sentence)
  );
}
