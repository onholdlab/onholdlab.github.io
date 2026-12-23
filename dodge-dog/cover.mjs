// 封面拍哪一刻。做法：AGENTS.md〈封面〉
export default {
  share: { zh: ['閃身犬', '倖存割草，主角是一隻會閃身的狗。'], en: ['Dodge Dog', 'A survivors-like starring a dog.'], alt: '一隻金色和一隻黑色的狗站在草地上' },
  use: 'two-dogs', settle: 30, view: { width: 860, height: 640 }, scale: 3, moments: { 'two-dogs': { why: '兩隻狗選一隻', run: 1200, fill: .9, icon: () => ({ x: innerWidth * .15, y: innerHeight * .17, w: innerWidth * .24, h: innerHeight * .5 }), subject: () => ({ x: innerWidth * .12, y: innerHeight * .17, w: innerWidth * .76, h: innerHeight * .6 }) } } };
