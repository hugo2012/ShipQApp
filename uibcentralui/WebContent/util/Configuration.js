sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/Device"
], function (JSONModel, Device) {
	"use strict";

	return {
		OUTBOX_KEY: "OUTBOX",
		EXPERT_KEY: "EXPERT",
		STANDARD_KEY: "STANDARD",

		OUTBOX_PATTERN: "outbox=true",
		EXPERT_PATTERN: "expertMode=true",
		STANDARD_PATTERN: "#WorkflowTask-displayInbox",

		TABLE_GROWING: true,
		TABLE_GROWING_THRESHOLD: 1000,

		UIB_PRODUCTION_HOSTNAME: [
			"ic.bosch.com",
			"inside.bosch.com",
			"pxg.wdisp.bosch.com",
			"rb-mobile-ms-portal.bosch.com",
			"rb3pxga0.server.bosch.com"
		],
		DYNAMIC_TEXT_USERS: [
			"T_UIB80001",
			"UIY1HC",
			"DOY1HC",
			"DNH3HC"
		],
		SEMI_REQUEST_SYSTEMS: [
			"CNT2E_UIB_L"
		],
		SINGLE_REQUEST_SYSTEMS: [
			"ATLAS_UIB_L",
			"CMT_UIB_L",
			"EFLOW_UIB_L",
			"ISOURCE_UIB_L",
			"ISRAPI_UIB_L",
			"MRD_UIB_L",
			"PISA_UIB_L",
			"TRAVEL_UIB_L",
			"XORDER_UIB_L"
		],
		RBVH_TRADING_TASK_TYPES: [
			"TS90001028",
			"TS90001031"
		],
		BUDGET_APPROVAL_TASK_TYPES: [
			"TS95001010"
		],
		STOCK_TAKING_TASK_TYPES: [
			"TS96001535",
			"TS96001536",
			"TS96001561",
			"TS96001567"
		],
		APM_SYSTEMS: [
			"PM7011_UIB_L_TRU",
			"YM7011_UIB_L_TRU"
		],
		CRMC_SYSTEMS: [
			"PD4011_UIB_L_TRU"
		],
		CRMC_TASK_TYPES: [
			"TS90000324",
			"TS00008267"
		],
		GMMC_SYSTEMS: [
			"P38011_UIB_L_TRU",
			"P45011_UIB_L_TRU",
			"P47011_UIB_L_TRU",
			"P72011_UIB_L_TRU",
			"P74011_UIB_L_TRU",
			"P79011_UIB_L_TRU",
			"P81011_UIB_L_TRU",
			"P87011_UIB_L_TRU",
			"P99011_UIB_L_TRU",
			"POE011_UIB_L_TRU",
			"PS0011_UIB_L_TRU"
		],
		GMMC_TASK_TYPES: [
			"TS00008267",
			"TS96001390",
			"TS96001467",
			"TS96001469",
			"TS96001471",
			"TS96001472",
			"TS96001504",
			"TS96001508",
			"TS96001530",
			"TS96001588",
			"TS97001572",
			"TS97001573",
			"TS97001576"
		],
		IPT_SYSTEMS: [
			"IPT_UIB_L",
			"IPTMA_UIB_L"
		],
		ISOURCE_SYSTEMS: [
			"ISOURCE_UIB_L",
			"ISRAPI_UIB_L"
		],
		PPMGR_SYSTEMS: [
			"PPM011_UIB_L_TRU",
			"YPM011_UIB_L_TRU"
		],
		PPMGR_TASK_TYPES: [
			"TS90000141"
		],
		TT_PO_SYSTEMS: [
			"PTT011_UIB_L_TRU"
		],
		TT_PO_TASK_TYPES: [
			"TS90300143"
		],
		FRAGMENTS_PREFIX: "com.bosch.uib.rb0g.uib_central_ui.fragments.",
		HEADER_FRAGMENTS: {
			DEFAULT: "ObjectHeader",
			ATLAS_UIB_L: "ObjectHeader_Atlas",
			EFLOW_UIB_L: "ObjectHeader_eFlow",
			ESMSN_UIB_L: "ObjectHeader_ESM",
			GMMC: "ObjectHeader_GMMC",
			TT_PO: "ObjectHeader_TT_PO",
			PILUM_UIB_L: "ObjectHeader_Pilum",
			TRAVEL_UIB_L: "ObjectHeader_bTravel",
			SWAP_UIB_L: "ObjectHeader_Swap",
			IPT_UIB_L: "ObjectHeader_IPT",
			IPTMA_UIB_L: "ObjectHeader_IPT",
			ISTAR_UIB_L: "ObjectHeader_iStar",
			ISOURCE_UIB_L: "ObjectHeader_iSource",
			ISRAPI_UIB_L: "ObjectHeader_iSource",
			ITSP_UIB_L: "ObjectHeader_ITSP",
			ITSPSN_UIB_L: "ObjectHeader_ITSPSN",
			P45011_UIB_L_TRU: "ObjectHeader_POE",
			P47011_UIB_L_TRU: "ObjectHeader_POE",
			P66011_UIB_L_TRU: "ObjectHeader_POE",
			P72011_UIB_L_TRU: "ObjectHeader_POE",
			P74011_UIB_L_TRU: "ObjectHeader_POE",
			P77011_UIB_L_TRU: "ObjectHeader_POE",
			P79011_UIB_L_TRU: "ObjectHeader_POE",
			P81011_UIB_L_TRU: "ObjectHeader_POE",
			P87011_UIB_L_TRU: "ObjectHeader_POE",
			P99011_UIB_L_TRU: "ObjectHeader_POE",
			POE011_UIB_L_TRU: "ObjectHeader_POE",
			PP_UIB_L: "ObjectHeader_PP"
		},
		COMMENTS_FRAGMENTS: {
			DEFAULT: "Comments",
			IGPM_UIB_L: "Comments_iGpm",
			IPT_UIB_L: "Comments_IPT",
			IPTMA_UIB_L: "Comments_IPT",
			SWAP_UIB_L: "Comments_Swap"
		},
		ATTACHMENTS_FRAGMENTS: {
			DEFAULT: "Attachments",
			PEI011_UIB_L_TRU: "Attachments_AmMgp",
			IGPM_UIB_L: "Attachments_iGpm",
			IPT_UIB_L: "Attachments_IPT",
			IPTMA_UIB_L: "Attachments_IPT",
			PP_UIB_L: "Attachments_PP"
		},
		DECISION_WARNING_MESSAGES: [{
			SystemAlias: "PHL011_UIB_L_TRU",
			TaskTypes: [
				"TS01800346",
				"TS01800347"
			],
			Messages: [{
				NEGATIVE: "custom.message.decisionWarning.cph.reject"
			}]
		}],
		DECISION_NOTE_LENGTH: {
			DEFAULT: 10000,
			PILUM_UIB_L: 3000
		},
		DECISION_NOTE_COUNT_SYSTEMS: [
			"PILUM_UIB_L"
		],
		BREAK_WORD_CUSTOM_HEADER_AREA_SYSTEMS: [
			"MRD_UIB_L",
			"PPM011_UIB_L_TRU",
			"Q8B011_UIB_L_TRU",
			"P1M011_UIB_L_TRU",
			"T1M011_UIB_L_TRU"
		],
		BREAK_WORD_CUSTOM_HEADER_AREA_TASK_TYPES: [
			"TS",
			"TS90000129",
			"TS00800531",
			"TS02000702"
		],
		EXCLUDE_LAST_ROW_SYSTEMS: [
			"PD4011_UIB_L_TRU"
		],
		EXCLUDE_LAST_ROW_TASK_TYPES: [
			"TS90000324",
			"TS00008267"
		],
		HIDE_MESSAGE_STRIP_SYSTEMS: [
			"EFLOW_UIB_L",
			"WORKON2_UIB_L",
			"WORKON2D_UIB_L"
		],
		HIDE_REQUEST_INFORMATION_BUTTON_TASK_TYPES: [
			"TS96007929",
			"TS96007934"
		],
		FILE_UPLOAD_SYSTEMS: [{
			SystemAlias: "PM7011_UIB_L_TRU",
			MultipleFilesUpload: false,
			FileExtensions: [
				"css",
				"doc",
				"docx",
				"html",
				"jpg",
				"msg",
				"pdf",
				"rtf",
				"txt",
				"xls",
				"xlsx",
				"xml"
			]
		}, {
			SystemAlias: "PD4011_UIB_L_TRU",
			MultipleFilesUpload: true
		}, {
			SystemAlias: "PDX011_UIB_L_TRU",
			MultipleFilesUpload: true,
			FileExtensions: [
				"doc",
				"docx",
				"gif",
				"jpg",
				"msg",
				"pdf",
				"ppt",
				"pptx",
				"rtf",
				"xls",
				"xlsx"
			]
		}, {
			SystemAlias: "PEI011_UIB_L_TRU",
			MultipleFilesUpload: true
		}, {
			SystemAlias: "PPM011_UIB_L_TRU",
			MultipleFilesUpload: true,
			FileExtensions: [
				"doc",
				"docx",
				"gif",
				"jpg",
				"msg",
				"pdf",
				"png",
				"ppt",
				"pptx",
				"rtf",
				"txt",
				"xls",
				"xlsx"
			]
		}],
		PDF_VIEWER_SYSTEMS: [
			"CMT_UIB_L"
		],
		GS_PROMOTION_SYSTEMS: [
			"PDX011_UIB_L_TRU",
			"TRAVEL_UIB_L"
		],
		STRIP_HTML_TAGS_SYSTEMS: [
			"IPT_UIB_L",
			"IPTMA_UIB_L"
		],
		/* eslint-disable sap-no-hardcoded-url */
		MYA_CHATBOT_URL_DEVELOPMENT: "https://bapcs-azure-window-ci-bgsw-dl2-bap-platform.apps.de3pro.osh.ipz001.internal.bosch.cloud/?b=3c272d0e-f84b-4c1e-994c-ca213741e8f1&uib=true",
		MYA_CHATBOT_URL_PRODUCTION: "https://bapcsprodchat.azurewebsites.net/?b=e2e7e84c-aa38-4bc4-8229-e42b7d0176c8&uib=true",
		fnCreateDeviceModel: function () {
			var oModel = new JSONModel(Device);
			oModel.setDefaultBindingMode("OneWay");
			return oModel;
		},
		fnCreateConfigModel: function (oStartupParameters) {
			var oData = this._fnParseStartupParameters(oStartupParameters);
			var oModel = new JSONModel(oData);
			oModel.setDefaultBindingMode("OneWay");
			return oModel;
		},
		fnIsProductionEnvironment: function () {
			var sHostName = window.location.hostname;
			return this.UIB_PRODUCTION_HOSTNAME.indexOf(sHostName) !== -1;
		},
		_fnParseStartupParameters: function (oStartupParameters) {
			if (Object.keys(oStartupParameters).length === 0) {
				return {
					noStartupParameters: true
				};
			}
			var oResult = {
				CustomFooter: false,
				fragments: {},
				viewMode: {
					outbox: this._getViewMode(this.OUTBOX_KEY),
					expert: this._getViewMode(this.EXPERT_KEY),
					standard: this._getViewMode(this.STANDARD_KEY)
				}
			};
			for (var key in oStartupParameters) {
				for (var i = 0; i < oStartupParameters[key].length; i++) {
					var oData = this._fnRemoveSpecialCharacters(oStartupParameters[key][i]);
					if (key === "CustomFooter") {
						oResult[key] = oData === "true" ? true : false;
					} else {
						oResult[key] = oData;
					}
				}
			}
			oResult.fragments.header = this._getHeaderFragmentName(oResult.SystemAlias, oResult.TaskType, this.HEADER_FRAGMENTS);
			oResult.fragments.comments = this._getFragmentName(oResult.SystemAlias, this.COMMENTS_FRAGMENTS);
			oResult.fragments.attachments = this._getAttachmentsFragmentName(oResult.SystemAlias, oResult.TaskType, this.ATTACHMENTS_FRAGMENTS);
			oResult.viewMode.semiRequest = this._checkSemiRequestSystems(oResult.SystemAlias);
			oResult.viewMode.singleRequest = this._checkSingleRequestSystems(oResult.SystemAlias);
			oResult.viewMode.apmSystem = this._checkApmSystems(oResult.SystemAlias);
			oResult.viewMode.crmcSystem = this._checkCrmcSystems(oResult.SystemAlias, oResult.TaskType);
			oResult.viewMode.gmmcSystem = this._checkGmmcSystems(oResult.SystemAlias, oResult.TaskType);
			oResult.viewMode.iptSystem = this._checkIptSystems(oResult.SystemAlias);
			oResult.viewMode.iSourceSystem = this._checkIsourceSystems(oResult.SystemAlias);
			oResult.viewMode.ppmGrSystem = this._checkPpmGrSystems(oResult.SystemAlias, oResult.TaskType);
			oResult.viewMode.breakWordCustomHeader = this._checkBreakWordCustomHeaderAreaSystems(oResult.SystemAlias, oResult.TaskType);
			oResult.viewMode.excludeLastRow = this._checkExcludeLastRowSystems(oResult.SystemAlias, oResult.TaskType);
			oResult.viewMode.hideMessageStrip = this._checkHideMessageStripSystems(oResult.SystemAlias);
			oResult.viewMode.hideRequestInformationButton = this._checkHideRequestInformationButtonTaskTypes(oResult.TaskType);
			oResult.viewMode.multipleFilesUpload = this._checkMultipleFilesUploadSystems(oResult.SystemAlias);
			oResult.viewMode.fileUploadFileExtensions = this._checkFileUploadFileExtensions(oResult.SystemAlias);
			oResult.viewMode.pdfViewerSystem = this._checkPdfViewerSystems(oResult.SystemAlias);
			oResult.viewMode.gsPromotionSystem = this._checkGsPromotionSystems(oResult.SystemAlias);
			oResult.viewMode.stripHtmlTagsSystem = this._checkStripHtmlTagsSystems(oResult.SystemAlias);
			oResult.tableGrowing = this.TABLE_GROWING;
			oResult.tableGrowingThreshold = this.TABLE_GROWING_THRESHOLD;
			oResult.decisionWarningMessages = this._getDecisionWarningMessages(oResult.SystemAlias, oResult.TaskType);
			oResult.decisionNoteLength = this._getDecisionNoteLengthConfiguration(oResult.SystemAlias);
			oResult.exceededText = this._getExceededTextConfiguration(oResult.SystemAlias);
			return oResult;
		},
		_getFragmentName: function (sSystemAlias, oConfiguration) {
			var sFragmentName = oConfiguration.hasOwnProperty(sSystemAlias) ? oConfiguration[sSystemAlias] : oConfiguration.DEFAULT;
			return this.FRAGMENTS_PREFIX + sFragmentName;
		},
		_getHeaderFragmentName: function (sSystemAlias, sTaskType, oConfiguration) {
			var sFragmentName = oConfiguration.hasOwnProperty(sSystemAlias) ? oConfiguration[sSystemAlias] : oConfiguration.DEFAULT;
			if (sFragmentName === "ObjectHeader_POE" && this.BUDGET_APPROVAL_TASK_TYPES.indexOf(sTaskType) !== -1) {
				sFragmentName = oConfiguration.DEFAULT;
			} else if (sFragmentName === "ObjectHeader_POE" && this.STOCK_TAKING_TASK_TYPES.indexOf(sTaskType) !== -1) {
				sFragmentName = oConfiguration.DEFAULT;
			} else if (this.GMMC_SYSTEMS.indexOf(sSystemAlias) !== -1 && this.GMMC_TASK_TYPES.indexOf(sTaskType) !== -1) {
				sFragmentName = oConfiguration.GMMC;
			} else if (this.TT_PO_SYSTEMS.indexOf(sSystemAlias) !== -1 && this.TT_PO_TASK_TYPES.indexOf(sTaskType) !== -1) {
				sFragmentName = oConfiguration.TT_PO;
			}
			return this.FRAGMENTS_PREFIX + sFragmentName;
		},
		_getAttachmentsFragmentName: function (sSystemAlias, sTaskType, oConfiguration) {
			var sFragmentName = oConfiguration.hasOwnProperty(sSystemAlias) ? oConfiguration[sSystemAlias] : oConfiguration.DEFAULT;
			if (sSystemAlias === "PEI011_UIB_L_TRU" && this.RBVH_TRADING_TASK_TYPES.indexOf(sTaskType) !== -1) {
				sFragmentName = oConfiguration.DEFAULT;
			}
			return this.FRAGMENTS_PREFIX + sFragmentName;
		},
		_getDecisionWarningMessages: function (sSystemAlias, sTaskType) {
			var aResult;
			for (var i = 0; i < this.DECISION_WARNING_MESSAGES.length; i++) {
				var oSetting = this.DECISION_WARNING_MESSAGES[i];
				if (oSetting.SystemAlias === sSystemAlias && oSetting.TaskTypes.indexOf(sTaskType) !== -1) {
					aResult = oSetting.Messages;
				}
			}
			return aResult;
		},
		_getDecisionNoteLengthConfiguration: function (sSystemAlias) {
			return this.DECISION_NOTE_LENGTH.hasOwnProperty(sSystemAlias) ? this.DECISION_NOTE_LENGTH[sSystemAlias] : this.DECISION_NOTE_LENGTH.DEFAULT;
		},
		_getExceededTextConfiguration: function (sSystemAlias) {
			var bResult = false;
			if (this.DECISION_NOTE_COUNT_SYSTEMS.indexOf(sSystemAlias) !== -1) {
				bResult = true;
			}
			return bResult;
		},
		_fnRemoveSpecialCharacters: function (sInput) {
			var rRegex = /[^a-zA-Z0-9-_. ]/g;
			return sInput.replace(rRegex, "");
		},
		_getViewMode: function (sMode) {
			var bResult = false;
			var sUrl = window.location.href;
			switch (sMode) {
			case this.OUTBOX_KEY:
				bResult = sUrl.indexOf(this.OUTBOX_PATTERN) !== -1;
				break;
			case this.EXPERT_KEY:
				bResult = sUrl.indexOf(this.EXPERT_PATTERN) !== -1;
				break;
			case this.STANDARD_KEY:
				bResult = sUrl.indexOf(this.STANDARD_PATTERN) !== -1;
				break;
			}
			return bResult;
		},
		_checkSemiRequestSystems: function (sSystemAlias) {
			return this.SEMI_REQUEST_SYSTEMS.indexOf(sSystemAlias) !== -1;
		},
		_checkSingleRequestSystems: function (sSystemAlias) {
			return this.SINGLE_REQUEST_SYSTEMS.indexOf(sSystemAlias) !== -1;
		},
		_checkApmSystems: function (sSystemAlias) {
			return this.APM_SYSTEMS.indexOf(sSystemAlias) !== -1;
		},
		_checkCrmcSystems: function (sSystemAlias, sTaskType) {
			return this.CRMC_SYSTEMS.indexOf(sSystemAlias) !== -1 && this.CRMC_TASK_TYPES.indexOf(sTaskType) !== -1;
		},
		_checkGmmcSystems: function (sSystemAlias, sTaskType) {
			return this.GMMC_SYSTEMS.indexOf(sSystemAlias) !== -1 && this.GMMC_TASK_TYPES.indexOf(sTaskType) !== -1;
		},
		_checkIptSystems: function (sSystemAlias) {
			return this.IPT_SYSTEMS.indexOf(sSystemAlias) !== -1;
		},
		_checkIsourceSystems: function (sSystemAlias) {
			return this.ISOURCE_SYSTEMS.indexOf(sSystemAlias) !== -1;
		},
		_checkPpmGrSystems: function (sSystemAlias, sTaskType) {
			return this.PPMGR_SYSTEMS.indexOf(sSystemAlias) !== -1 && this.PPMGR_TASK_TYPES.indexOf(sTaskType) !== -1;
		},
		_checkBreakWordCustomHeaderAreaSystems: function (sSystemAlias, sTaskType) {
			return this.BREAK_WORD_CUSTOM_HEADER_AREA_SYSTEMS.indexOf(sSystemAlias) !== -1 && this.BREAK_WORD_CUSTOM_HEADER_AREA_TASK_TYPES.indexOf(
				sTaskType) !== -1;
		},
		_checkExcludeLastRowSystems: function (sSystemAlias, sTaskType) {
			return this.EXCLUDE_LAST_ROW_SYSTEMS.indexOf(sSystemAlias) !== -1 && this.EXCLUDE_LAST_ROW_TASK_TYPES.indexOf(sTaskType) !== -1;
		},
		_checkHideMessageStripSystems: function (sSystemAlias) {
			return this.HIDE_MESSAGE_STRIP_SYSTEMS.indexOf(sSystemAlias) !== -1;
		},
		_checkHideRequestInformationButtonTaskTypes: function (sTaskType) {
			return this.HIDE_REQUEST_INFORMATION_BUTTON_TASK_TYPES.indexOf(sTaskType) !== -1;
		},
		_checkMultipleFilesUploadSystems: function (sSystemAlias) {
			for (var i = 0; i < this.FILE_UPLOAD_SYSTEMS.length; i++) {
				if (this.FILE_UPLOAD_SYSTEMS[i].SystemAlias === sSystemAlias && this.FILE_UPLOAD_SYSTEMS[i].MultipleFilesUpload) {
					return true;
				}
			}
			return false;
		},
		_checkFileUploadFileExtensions: function (sSystemAlias) {
			for (var i = 0; i < this.FILE_UPLOAD_SYSTEMS.length; i++) {
				if (this.FILE_UPLOAD_SYSTEMS[i].SystemAlias === sSystemAlias && this.FILE_UPLOAD_SYSTEMS[i].FileExtensions && this.FILE_UPLOAD_SYSTEMS[
						i].FileExtensions.length > 0) {
					return this.FILE_UPLOAD_SYSTEMS[i].FileExtensions;
				}
			}
			return [];
		},
		_checkPdfViewerSystems: function (sSystemAlias) {
			return this.PDF_VIEWER_SYSTEMS.indexOf(sSystemAlias) !== -1;
		},
		_checkGsPromotionSystems: function (sSystemAlias) {
			return this.GS_PROMOTION_SYSTEMS.indexOf(sSystemAlias) !== -1;
		},
		_checkStripHtmlTagsSystems: function (sSystemAlias) {
			return this.STRIP_HTML_TAGS_SYSTEMS.indexOf(sSystemAlias) !== -1;
		}
	};
}, true);