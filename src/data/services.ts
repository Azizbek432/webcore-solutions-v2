export interface ServiceItem {
  id: string;
  titleKey: string;
  category: 'web' | 'mobile' | 'ai' | 'bot';
  price: string;
  descKey: string;
  featuresKeys: string[];
  popular?: boolean;
}

export const servicesData: ServiceItem[] = [
  {
    id: 'web-app',
    titleKey: 'serviceWebTitle',
    category: 'web',
    price: '$350+',
    descKey: 'serviceWebDesc',
    featuresKeys: ['featWeb1', 'featWeb2', 'featWeb3', 'featWeb4'],
    popular: true,
  },
  {
    id: 'mobile-app',
    titleKey: 'serviceMobileTitle',
    category: 'mobile',
    price: '$300+',
    descKey: 'serviceMobileDesc',
    featuresKeys: ['featMob1', 'featMob2', 'featMob3', 'featMob4'],
  },
  {
    id: 'ai-integration',
    titleKey: 'serviceAiTitle',
    category: 'ai',
    price: '$200+',
    descKey: 'serviceAiDesc',
    featuresKeys: ['featAi1', 'featAi2', 'featAi3', 'featAi4'],
  },
  {
    id: 'telegram-automation',
    titleKey: 'serviceBotTitle',
    category: 'bot',
    price: '$120+',
    descKey: 'serviceBotDesc',
    featuresKeys: ['featBot1', 'featBot2', 'featBot3', 'featBot4'],
  },
];