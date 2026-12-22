import PageHeader from '../components/molecules/PageHeader';
import Screen from '../components/molecules/Screen';
import TopTabs from '../components/molecules/TopTabs';
import { useFocusReload } from '../hooks/useFocusReload';
import { useUnreadCount } from '../hooks/useHomeData';
import { texts } from '../utils/texts';
import MarketTab from './MarketTab';
import OrdersTab from './OrdersTab';
import PortfolioTab from './PortfolioTab';

const TABS = [
  { key: 'market', label: texts.tabMarket },
  { key: 'portfolio', label: texts.tabPortfolio },
  { key: 'orders', label: texts.tabOrders },
];

/**
 * Tab Investasi (guide §6.1): tab atas Pasar · Portofolio · Order (frame I1, I11, I14).
 * Bagian aktif, saringan, dan halaman disimpan di parameter route (guide §7.1), mis.
 * navigate('Invest', { tab: 'orders' }) dari pintasan Beranda.
 *
 * Params (semua opsional): tab 'market'|'portfolio'|'orders', list 'all'|'watchlist',
 * filter 'all'|'open'|'done', marketPage, orderPage.
 *
 * @returns {JSX.Element}
 */
export default function InvestScreen({ navigation, route }) {
  const params = route.params ?? {};
  const tab = TABS.some((item) => item.key === params.tab) ? params.tab : 'market';
  const reloadKey = useFocusReload();
  const unread = useUnreadCount(reloadKey);

  const setParams = (next) => navigation.setParams(next);

  const header = (
    <PageHeader
      title={texts.investHeader}
      unreadCount={unread.data ?? 0}
      onPressNotifications={() => navigation.navigate('Notifications')}
    />
  );

  return (
    <Screen header={header} noBottomInset scroll={false}>
      <TopTabs label={texts.investTabsLabel} items={TABS} value={tab} onChange={(key) => setParams({ tab: key })} />
      {tab === 'market' ? (
        <MarketTab
          navigation={navigation}
          list={params.list === 'watchlist' ? 'watchlist' : 'all'}
          page={params.marketPage ?? 1}
          search={params.search ?? ''}
          onChangeParams={setParams}
          reloadKey={reloadKey}
        />
      ) : null}
      {tab === 'portfolio' ? (
        <PortfolioTab navigation={navigation} onChangeParams={setParams} reloadKey={reloadKey} />
      ) : null}
      {tab === 'orders' ? (
        <OrdersTab
          navigation={navigation}
          filter={['open', 'done'].includes(params.filter) ? params.filter : 'all'}
          page={params.orderPage ?? 1}
          onChangeParams={setParams}
          reloadKey={reloadKey}
        />
      ) : null}
    </Screen>
  );
}
