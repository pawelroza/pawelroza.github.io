'use strict';
// Reference cards are kept with the site. No external scripts are loaded.
const methods = (() => {
  const rp = (path,title) => ['https://www.rp-photonics.com/'+path+'.html','RP Photonics · '+title];
  const refs = {
    pulse:rp('gaussian_pulses','Gaussian Pulses — нормировка по FWHM'),
    intensity:rp('spotlight_2009_10_03','Peak Intensity of Gaussian Beam — множитель 2'),
    dose:rp('fluence','Fluence — энергетическая экспозиция'),
    power:rp('optical_power','Optical Power — средняя и пиковая мощность'),
    beam:rp('gaussian_beams','Gaussian Beams — радиус и длина Рэлея'),
    m2:rp('m2_factor','M² Factor — распространение по вторым моментам'),
    matrix:rp('abcd_matrix','ABCD Matrix — линзы, зеркала и параметр q'),
    beat:rp('beat_note','Beat Note — разностная частота'),
    interference:rp('interference','Interference — видность и поляризация'),
    c:['https://www.bipm.org/en/si-base-units/metre','BIPM · Скорость света в вакууме и определение метра'],
    fsr:rp('free_spectral_range','Free Spectral Range — межмодовый интервал'),
    group:rp('group_index','Group Index — групповая задержка'),
    stability:rp('stability_zones_of_optical_resonators','Stability Zones of Optical Resonators'),
    refraction:rp('refraction','Refraction — закон Снеллиуса'),
    geometry:rp('geometrical_optics','Geometrical Optics — ход лучей и отражение'),
    holography:rp('holography','Holography — интерференционная запись'),
    mirror:['https://doi.org/10.3390/polym13213843','Polymers 13, 3843 (2021) · Поворот сборки и период, с. 4'],
    moser:['https://doi.org/10.1088/0022-3727/41/22/224003','C. Moser и др. (2008) · Запись объёмных голографических фильтров в стекле'],
    benzyl:['https://pubchem.ncbi.nlm.nih.gov/compound/benzylalcohol#section=Refractive-Index','PubChem · Benzyl Alcohol, CID 244, справочные данные'],
    lloyd:['https://ris.utwente.nl/ws/portalfiles/portal/5578240/laser_interference_lithography_-_Henk.pdf#page=4','Laser Interference Lithography · схема Ллойда, с. 4'],
    alcohol:['https://www.sigmaaldrich.com/US/en/product/sial/y0000167','Sigma-Aldrich · Бензиловый спирт Y0000167, показатель nᴰ при 20 °C'],
    kogelnik:['https://doi.org/10.1002/j.1538-7305.1969.tb01198.x','H. Kogelnik (1969) · Coupled Wave Theory for Thick Hologram Gratings, включая приложение о поляризации'],
    reflection:['https://optigrate.com/wp-content/uploads/2012-Optical-Engineering_RBG-Modeling.pdf','I. V. Ciapurin и др. (2012) · Отражательные решётки, Optical Engineering 51, 058001'],
    transmission:['https://optigrate.com/wp-content/uploads/2006-Optical-Engineering_TBG-Modeling.pdf','I. V. Ciapurin и др. (2006) · Пропускающие решётки, Optical Engineering 45, 015802'],
    klein:['https://pure.tue.nl/ws/files/2146761/200710486.pdf#page=38','TU Eindhoven · Параметр Клейна — Кука, формула (2.35)']
  };
  const references = keys => '<h3>Источники</h3><ol class="sources">'+keys.map(key=>{
    const [url,title]=refs[key];
    return '<li><a href="'+url+'" target="_blank" rel="noopener noreferrer">'+title+' ↗</a></li>';
  }).join('')+'</ol>';
  const card = (name,eq,explain) => '<div class="derivation"><h4>'+name+'</h4><div class="eq">'+eq+'</div><p>'+explain+'</p></div>';
  function theory(app,s){
    if(app==='pulse')return [
      card('Энергия и потери','E = T E₀ = T Pср / f<br>Pср, обр = f E','E₀ и Pср измерены перед оптикой. T — доля прошедшей энергии. Импульсы одинаковые, фоновая мощность вычтена.'),
      card('Форма импульса','Pпик = a E / τ<br>a = 2√(ln 2 / π) ≈ 0,9394 или 1','Первый коэффициент относится к гауссову импульсу с длительностью τ по FWHM, второй — к прямоугольному. Для перекрывающихся импульсов приведён пик одного импульса.'),
      card('Распределение по пятну','S = π Dₓ Dᵧ / 4<br>F₀ = k E / S<br>I₀ = k Pпик / S<br>Dₓ = 2√[k E / (π F₀ r)]','r = Dᵧ/Dₓ. Для круга r = 1. Для гауссова профиля k = 2, диаметры по 1/e², S — площадь внутри этого контура. Для равномерной засветки k = 1. Профиль во времени не меняется. На графике сечение вдоль x.'),
      references(['power','pulse','intensity','dose'])].join('');
    if(app==='beam')return [
      card('Свободное распространение','λэф = M² λ<br>z<sub>R</sub> = π w₀² / λэф<br>θ = λэф / (π w₀)<br>w(z) = w₀ √[1 + (z/z<sub>R</sub>)²]','θ — дальний полуугол в радианах. w — радиус 1/e² для гауссова пучка или половина диаметра D4σ для пучка, описанного вторыми моментами. M² сам по себе не задаёт профиль пятна.'),
      card('Тонкая линза','1/q = 1/R − i λэф / (π w²)<br>1/q′ = 1/q − 1/f<br>z₀′ = −Re q′<br>w₀′ = √(λэф Im q′ / π)','R — радиус фронта на линзе, положительный для расходящегося пучка. При плоском фронте 1/R = 0. В режиме распространения перед линзой q = zлинзы + i z<sub>R</sub>.'),
      card('Подбор фокуса','1/f = 1/R + √(1 − r²) / (r z*)<br>z* = π (Dвх/2)² / λэф','r = Dмин / Dвх. Выбрана действительная перетяжка за собирающей линзой. Модель параксиальная, в воздухе, без аберраций и обрезания. Предупреждение при 0,15 рад — ориентир интерфейса.'),
      references(['beam','m2','matrix'])].join('');
    if(app==='beat')return [
      card('Частота и период','Δν = c |λ₂ − λ₁| / (λ₁ λ₂)<br>T = 1 / Δν<br>λразн = c / Δν','Обе длины волны заданы в вакууме. c = 299 792 458 м/с. Длина волны разностной частоты также приведена для вакуума.'),
      card('Обратный расчёт','λ₂ = c / (c/λ₁ ± Δν)','Знак плюс даёт коротковолновую линию. Длинноволновая ветвь существует при Δν меньше частоты первой линии.'),
      card('Интерференция','V = 2 μ √r / (1 + r)<br>I(t) / ⟨I⟩ = 1 + V cos(2π Δν t)','r = P₂/P₁. μ от 0 до 1 — суммарное согласование поляризаций, пространственных мод и когерентности. Модель двух монохроматических волн, без полосы детектора и нелинейного преобразования.'),
      references(['beat','interference','c'])].join('');
    if(app==='resonator')return [
      card('Продольные моды','Lг = L + (nᵍ − 1) t<br>Δν = c / (2 Lг)','L — физическое расстояние между зеркалами, t — длина элемента. nᵍ = n − λ dn/dλ. В обратной задаче из групповой длины вычитается добавочная задержка элемента в единицах длины. Дисперсия зеркал опущена.'),
      card('Поперечная мода','Lпр = L − t + t/n<br>M = [ A, B | C, D ]<br>H = (A + D) / 2<br>Устойчивость при |H| &lt; 1','Матрица полного обхода от З₁ в координатах (x, nθ). Для участка длиной ℓ элемент B = ℓ/n, для зеркала C = −2/R, для тонкой линзы C = −1/f за проход. Укажите эквивалентный фокус в воздухе. Грани плоские, вход по нормали.'),
      card('Собственное решение','Cq² + (D − A)q − B = 0<br>w² = λ |q|² / (π Im q)','Выбирается Im q &gt; 0. Радиус TEM₀₀ по 1/e². На границе устойчивости размер не определяется однозначно. Астигматизм, апертуры и распределённое тепловое линзирование опущены.'),
      references(['fsr','group','matrix','stability','c'])].join('');
    const tr=!!s.kind;
    return [
      card('Брэгг · первый порядок',tr?'λ<sub>Б</sub> = 2 n Λ sin θ<sub>Б</sub> = 2 Λ sin α<sub>Б</sub>':'λ<sub>Б</sub> = 2 n Λ cos θ<sub>Б</sub>',
        (tr?'Плоскости решётки перпендикулярны входной грани.':'Плоскости решётки параллельны входной грани.')+' λ<sub>Б</sub> — вакуумная длина волны. θ<sub>Б</sub> в стекле, α<sub>Б</sub> в воздухе. Оба угла от нормали. Толщина однородной решётки не входит в условие фазового синхронизма.'),
      card('Ввод и обработка','sin α = n sin θ<br>Λзап = Λ / (1 + ε/100)','Прямой ввод требует n sin θ &lt; 1. Λ — конечный период. ε — измеренное изменение периода в процентах вдоль вектора решётки. Для усадки введите отрицательное число. Индекс n берётся после обработки на длине волны считывания.'),
      card('Связь волн по Когельнику','n(r) = n + Δn cos(K·r), |K| = 2π / Λ<br>ν = π Δn d C / (λ<sub>Б</sub> cos θ<sub>Б</sub>)<br>'+ (tr?'η<sub>Б</sub> = sin² ν':'η<sub>Б</sub> = tanh² ν'),
      'd — толщина модулированной области по нормали. Δn — амплитуда, половина размаха. Для s множитель C = 1, для p он равен |cos 2θ<sub>Б</sub>|. Это внутренняя эффективность без отражений от граней, потерь и усреднения по пучку.'),
      card('Расстройка и форма отклика',tr?
        'ξ = π d [λ/(2nΛ) − sin θ] / (Λ cos θ<sub>Б</sub>)<br>η = ν² sinc²(√(ν² + ξ²))':
        'ξ = 2π n d [cos θ / λ − cos θ<sub>Б</sub> / λ<sub>Б</sub>]<br>u² = ν² − ξ²<br>A = ν² (sinh u / u)²<br>η = A / (1 + A)',
        (tr?'Оценивается центральный лепесток при ν < π.':'При u² &lt; 0 используется sin |u| / |u|. Вблизи нормали учитывается нелинейное изменение cos θ.')+' В слабом пределе η/η<sub>Б</sub> = sinc² ξ, где sinc x = sin x / x и sinc 0 = 1. Абсолютная эффективность в этом режиме неизвестна.'),
      card('Ширина и границы модели',tr?'Q = 2π λ<sub>Б</sub> d / (n Λ²)':'N = d / Λ',
        'FWHM — расстояние между ближайшими пересечениями половины отклика при Брэгге. Для отражения вблизи нормали учитывается объединение двух угловых пиков. Решение бисекцией по |ξ|. При сканировании одной величины другая фиксирована. Показатель n и связь ν фиксированы в точке Брэгга. Плоская волна, равномерная синусоидальная модуляция, малые расстройки. Дисперсия, наклон штрихов, чирп, аподизация и расходимость исключены. '+
        (tr?'Q ≥ 10 — ориентир для двухволновой модели. Сравнение Q с 10ν служит дополнительным предупреждением о сильной связи.':'Порог 10 периодов — ограничение калькулятора для многослойного приближения.')),
      references(['refraction','kogelnik',tr?'transmission':'reflection',...(tr?['klein']:[])])].join('');
  }
  return {card,references,theory};
})();
