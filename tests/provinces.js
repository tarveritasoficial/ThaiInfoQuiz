// Checks that each boundary really is the province it is labelled as: the known
// location of every provincial capital must fall inside that province's polygon.
const assert=require('assert'),{features}=JSON.parse(require('fs').readFileSync(__dirname+'/../data/thailand-provinces.geojson'));
// code, English name, capital longitude, capital latitude
const capitals=`10,Bangkok,100.5018,13.7563
11,Samut Prakan,100.5998,13.5991
12,Nonthaburi,100.5144,13.8622
13,Pathum Thani,100.5250,14.0208
14,Phra Nakhon Si Ayutthaya,100.5684,14.3532
15,Ang Thong,100.4550,14.5896
16,Lop Buri,100.6534,14.7995
17,Sing Buri,100.3967,14.8907
18,Chai Nat,100.1251,15.1852
19,Saraburi,100.9101,14.5289
20,Chon Buri,100.9847,13.3611
21,Rayong,101.2816,12.6814
22,Chanthaburi,102.1039,12.6113
23,Trat,102.5176,12.2428
24,Chachoengsao,101.0770,13.6904
25,Prachin Buri,101.3720,14.0510
26,Nakhon Nayok,101.2131,14.2069
27,Sa Kaeo,102.0646,13.8140
30,Nakhon Ratchasima,102.0978,14.9799
31,Buri Ram,103.1029,14.9930
32,Surin,103.4937,14.8818
33,Si Sa Ket,104.3220,15.1186
34,Ubon Ratchathani,104.8570,15.2287
35,Yasothon,104.1453,15.7921
36,Chaiyaphum,102.0316,15.8068
37,Amnat Charoen,104.6258,15.8657
38,Bueng Kan,103.6466,18.3609
39,Nong Bua Lam Phu,102.4260,17.2218
40,Khon Kaen,102.8360,16.4322
41,Udon Thani,102.7872,17.4138
42,Loei,101.7223,17.4860
43,Nong Khai,102.7413,17.8783
44,Maha Sarakham,103.3008,16.1851
45,Roi Et,103.6520,16.0538
46,Kalasin,103.5065,16.4314
47,Sakon Nakhon,104.1486,17.1545
48,Nakhon Phanom,104.7695,17.3920
49,Mukdahan,104.7235,16.5453
50,Chiang Mai,98.9853,18.7883
51,Lamphun,99.0087,18.5745
52,Lampang,99.4909,18.2888
53,Uttaradit,100.0993,17.6201
54,Phrae,100.1403,18.1446
55,Nan,100.7730,18.7756
56,Phayao,99.9020,19.1665
57,Chiang Rai,99.8325,19.9105
58,Mae Hong Son,97.9654,19.3020
60,Nakhon Sawan,100.1372,15.7047
61,Uthai Thani,100.0245,15.3835
62,Kamphaeng Phet,99.5226,16.4828
63,Tak,99.1258,16.8840
64,Sukhothai,99.8230,17.0056
65,Phitsanulok,100.2659,16.8211
66,Phichit,100.3488,16.4429
67,Phetchabun,101.1591,16.4190
70,Ratchaburi,99.8134,13.5283
71,Kanchanaburi,99.5328,14.0228
72,Suphan Buri,100.1177,14.4745
73,Nakhon Pathom,100.0617,13.8199
74,Samut Sakhon,100.2744,13.5475
75,Samut Songkhram,100.0023,13.4098
76,Phetchaburi,99.9447,13.1119
77,Prachuap Khiri Khan,99.7973,11.8126
80,Nakhon Si Thammarat,99.9631,8.4304
81,Krabi,98.9063,8.0863
82,Phang-nga,98.5299,8.4509
83,Phuket,98.3923,7.8804
84,Surat Thani,99.3215,9.1382
85,Ranong,98.6348,9.9658
86,Chumphon,99.1800,10.4930
90,Songkhla,100.5951,7.1898
91,Satun,100.0674,6.6238
92,Trang,99.6114,7.5563
93,Phatthalung,100.0779,7.6167
94,Pattani,101.2505,6.8695
95,Yala,101.2804,6.5411
96,Narathiwat,101.8253,6.4264`.split('\n').map(l=>l.split(','));
const inRing=([x,y],ring)=>ring.reduce((inside,[x1,y1],i)=>{const [x2,y2]=ring[(i+1)%ring.length];return (y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1?!inside:inside;},false);
const contains=(g,p)=>(g.type==='Polygon'?[g.coordinates]:g.coordinates).some(([outer,...holes])=>inRing(p,outer)&&!holes.some(h=>inRing(p,h)));
assert.equal(features.length,77);assert.equal(capitals.length,77);
assert.equal(new Set(features.map(f=>f.properties.name_en)).size,77,'duplicate names');
const problems=[];
for(const [code,name,lon,lat] of capitals){
  const hits=features.filter(f=>contains(f.geometry,[+lon,+lat])).map(f=>f.properties.code+' '+f.properties.name_en);
  if(hits.join()!==code+' '+name)problems.push(code+' '+name+' -> '+(hits.join(', ')||'nothing'));
}
if(problems.length){console.log('FAIL\n'+problems.join('\n'));process.exit(1);}
console.log('ok   all 77 capitals fall inside their own province');
