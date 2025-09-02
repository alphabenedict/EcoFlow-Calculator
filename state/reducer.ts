import { AppState, AppAction } from './types';
import { ALL_PRODUCTS } from '../constants';

export const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'SET_PROJECT_NAME':
      return { ...state, projectName: action.payload };
    case 'SET_PRODUCT_QUANTITY': {
      const { productId, quantity } = action.payload;
      const newQuantities = state.productQuantities.map(pq =>
        pq.productId === productId ? { ...pq, quantity: Math.max(0, quantity) } : pq
      );
      return { ...state, productQuantities: newQuantities };
    }
    case 'ADD_PRODUCT_TO_QUOTE': {
      const { productId, quantity } = action.payload;
      const existing = state.productQuantities.find(pq => pq.productId === productId);
      if (existing) {
        const newQuantities = state.productQuantities.map(pq =>
          pq.productId === productId ? { ...pq, quantity: pq.quantity + quantity } : pq
        );
        return { ...state, productQuantities: newQuantities };
      }
      return { ...state, productQuantities: [...state.productQuantities, { productId, quantity }] };
    }
    case 'REMOVE_PRODUCT_FROM_QUOTE': {
        const productIdToRemove = action.payload;
        const newQuantities = state.productQuantities
            .map(pq => (pq.productId === productIdToRemove ? { ...pq, quantity: 0 } : pq))
            .filter(pq => pq.quantity > 0);
        return { ...state, productQuantities: newQuantities };
    }
    case 'SET_STATE_VALUE':
      return { ...state, [action.payload.key]: action.payload.value };
    case 'SET_LEASING_RESIDUAL_VALUE':
      return { ...state, leasingResidualValuePercentage: action.payload };
    case 'SET_SUBSCRIPTION_PAYBACK_TARGET':
      return { ...state, subscriptionTargetPaybackMonths: action.payload };
    case 'SET_ENV_IMPACT_PARAMS':
        return { ...state, envImpactParams: action.payload };
    case 'SET_DIRECT_PURCHASE_COSTS':
        return { ...state, directPurchaseCosts: action.payload };
    case 'SET_SUBSCRIPTION_COSTS':
        return { ...state, subscriptionCosts: action.payload };
    case 'SET_LEASING_COSTS':
        return { ...state, leasingCosts: action.payload };
    case 'SET_AIRGUARD_ONLY_COSTS':
        return { ...state, airguardOnlyCosts: action.payload };
    case 'SET_ENV_IMPACT_RESULTS':
        return { ...state, envImpactResults: action.payload };
    case 'SET_DERIVED_COSTS':
      return {
        ...state,
        ...action.payload
      };
    case 'SET_DERIVED_SHIPPING_INPUTS':
      return { ...state, ...action.payload };
    case 'SET_SHIPPING_COSTS':
      return { ...state, ...action.payload };
    case 'SET_TCO_PARAMS': {
      const { maintParams, inflationRate, replacementsPerYear } = action.payload;
      return {
        ...state,
        tcoMaintParams: maintParams,
        tcoInflationRate: inflationRate,
        envImpactParams: {
          ...state.envImpactParams,
          replacementsPerYear: replacementsPerYear,
        },
      };
    }
    case 'SET_TCO_ANALYSIS_RESULTS':
      return { ...state, tcoAnalysisResults: action.payload };
    default:
      return state;
  }
};