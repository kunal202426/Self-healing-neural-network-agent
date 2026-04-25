/**
 * useRobotState — React reducer that manages all dashboard state.
 * Fed by WebSocket events from the backend.
 */

import { useReducer } from 'react';
import { INITIAL_STATE } from '../state/robotStateMachine.js';

function robotReducer(state, action) {
  switch (action.type) {
    case 'METRICS_UPDATE': {
      const d = action.payload;
      const newHistory = [...state.metricsHistory.slice(-99), d];
      return {
        ...state,
        epoch: d.epoch,
        loss: d.loss,
        valLoss: d.val_loss,
        accuracy: d.accuracy,
        valAccuracy: d.val_accuracy,
        gradientNorm: d.gradient_norm,
        gradientNormsPerLayer: d.gradient_norms_per_layer || [],
        learningRate: d.learning_rate,
        lossDelta: d.loss_delta,
        health: d.health ?? state.health,
        metricsHistory: newHistory,
      };
    }

    case 'FAULT_DETECTED':
      return {
        ...state,
        faultType: action.payload.fault_type,
        faultParts: action.payload.affected_parts || [],
        totalFaults: state.totalFaults + 1,
      };

    case 'STATE_CHANGE': {
      const d = action.payload;
      return {
        ...state,
        robotState: d.state,
        ...(d.fault_type && { faultType: d.fault_type }),
        ...(d.affected_parts && { faultParts: d.affected_parts }),
        ...(d.health !== undefined && { health: d.health }),
      };
    }

    case 'DIAGNOSIS':
      return {
        ...state,
        diagnosis: {
          faultType: action.payload.fault_type,
          text: action.payload.diagnosis,
          confidence: action.payload.confidence,
          patchName: action.payload.patch_name,
          patchCode: action.payload.patch_code,
          patchDescription: action.payload.patch_description,
        },
      };

    case 'HEALING_STARTED':
      return { ...state, robotState: 'healing', repairProgress: 0 };

    case 'HEALING_PROGRESS':
      return { ...state, repairProgress: action.payload.progress };

    case 'HEALING_COMPLETE': {
      const entry = {
        epoch: state.epoch,
        action: action.payload.patch_name || 'REPAIR',
        success: true,
      };
      return {
        ...state,
        robotState: 'healed',
        repairProgress: 100,
        totalRepairs: state.totalRepairs + 1,
        repairHistory: [...state.repairHistory, entry],
        faultType: null,
        faultParts: [],
      };
    }

    case 'HEALING_FAILED': {
      const entry = {
        epoch: state.epoch,
        action: 'REPAIR FAILED',
        success: false,
      };
      return {
        ...state,
        robotState: 'critical',
        totalFailed: state.totalFailed + 1,
        repairHistory: [...state.repairHistory, entry],
      };
    }

    case 'TRAINING_STARTED':
      return {
        ...state,
        isTraining: true,
        robotState: 'monitoring',
        modelName: action.payload.model_name || state.modelName,
        datasetName: action.payload.dataset || state.datasetName,
        totalEpochs: action.payload.epochs || state.totalEpochs,
        metricsHistory: [],
      };

    case 'TRAINING_DONE':
      return { ...state, isTraining: false, robotState: 'idle' };

    case 'SET_LLM_ONLINE':
      return { ...state, llmOnline: action.payload };

    case 'SET_CONFIG':
      return { ...state, ...action.payload };

    default:
      return state;
  }
}

export function useRobotState() {
  return useReducer(robotReducer, INITIAL_STATE);
}
