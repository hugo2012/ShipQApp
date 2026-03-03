sap.ui.define([
	"sap/base/Log",
	"sap/m/MessageToast",
	"sap/ui/model/json/JSONModel",
	"com/bosch/uib/rb0g/uib_central_ui/util/Configuration",
	"com/bosch/uib/rb0g/uib_central_ui/controller/BaseController"
], function (
	Log,
	MessageToast,
	JSONModel,
	Configuration,
	BaseController
) {
	"use strict";

	return BaseController.extend("com.bosch.uib.rb0g.uib_central_ui.controller.DynamicText", {

		onInit: function () {
			this.getRouter().attachRouteMatched(this.fnAuthenticate, this);
			var oData = {
				Busy: false,
				EnglishMessage: "",
				GermanMessage: "",
				NotificationType: -1,
				NewEnglishMessage: "",
				NewGermanMessage: "",
				NewNotificationType: -1
			};
			var oViewModel = new JSONModel(oData);
			this.setModel(oViewModel, "viewModel");
			this.oModel = this.getOwnerComponent().getModel("taskProcessing");
			this.fnLoadDefaultMessages();
			this.fnSetMarkdownGuide();
		},
		onAfterRendering: function () {
			this.fnHandleMaxLength();
		},
		fnAuthenticate: function (oEvent) {
			var sCurrentUserId = sap.ushell.Container.getUser().getId();
			var sRouteName = oEvent.getParameter("name");
			if (sRouteName === "dynamicText" && Configuration.DYNAMIC_TEXT_USERS.indexOf(sCurrentUserId) === -1) {
				this.getRouter().navTo("notFound");
			}
		},
		fnLoadDefaultMessages: function () {
			var oViewModel = this.getModel("viewModel");
			oViewModel.setProperty("/Busy", true);
			this.oModel.read("/ZDynamicTextSet", {
				urlParameters: {
					$orderby: "SystemAlias"
				},
				success: jQuery.proxy(this.fnLoadMessagesSuccessHandler, this),
				error: jQuery.proxy(this.fnLoadMessagesErrorHandler, this)
			});
		},
		fnLoadMessagesSuccessHandler: function (oData) {
			var oViewModel = this.getModel("viewModel");
			var oEnglishHtml = this.getView().byId("htmlEnglish");
			var oGermanHtml = this.getView().byId("htmlGerman");
			var fnGroupBy = function (xs, key) {
				return xs.reduce(function (rv, x) {
					(rv[x[key]] = rv[x[key]] || []).push(x);
					return rv;
				}, {});
			};
			var oGroupedByLanguages = fnGroupBy(oData.results, "Sequence");
			var aLanguages = Object.keys(oGroupedByLanguages);
			for (var i = 0; i < aLanguages.length; i++) {
				var sLanguageCode = aLanguages[i];
				if (sLanguageCode === "DE") {
					var sGermanMessage = "";
					for (var k = 0; k < oGroupedByLanguages[sLanguageCode].length; k++) {
						var oGermanItem = oGroupedByLanguages[sLanguageCode][k];
						sGermanMessage += oGermanItem.Task_Desc;
					}
					oViewModel.setProperty("/GermanMessage", sGermanMessage);
					oViewModel.setProperty("/NewGermanMessage", sGermanMessage);
					oGermanHtml.setContent(this.fnEncodeMessage(sGermanMessage));
				}
				if (sLanguageCode === "EN") {
					var sEnglishMessage = "";
					var sNotificationType = "";
					for (var j = 0; j < oGroupedByLanguages[sLanguageCode].length; j++) {
						var oEnglishItem = oGroupedByLanguages[sLanguageCode][j];
						sEnglishMessage += oEnglishItem.Task_Desc;
						sNotificationType += oEnglishItem.Value;
					}
					oViewModel.setProperty("/EnglishMessage", sEnglishMessage);
					oViewModel.setProperty("/NewEnglishMessage", sEnglishMessage);
					oViewModel.setProperty("/NotificationType", parseInt(sNotificationType, 10));
					oViewModel.setProperty("/NewNotificationType", parseInt(sNotificationType, 10));
					oEnglishHtml.setContent(this.fnEncodeMessage(sEnglishMessage));
				}
			}
			oViewModel.setProperty("/Busy", false);
		},
		fnLoadMessagesErrorHandler: function (oError) {
			Log.error(oError);
			MessageToast.show(this.getModel("i18n").getProperty("custom.central.dynamicText.loadMessagessFailed"));
		},
		fnEncodeMessage: function (sInput) {
			var sResult = "<div>" + this.fnMarkdownToHtml(sInput) + "</div>";
			return sResult;
		},
		fnMarkdownToHtml: function (sInput) {
			var aRules = [{
				p: /(\*\*\*)(.*?)\1/g,
				r: "<em><strong>$2</strong></em>"
			}, {
				p: /(\*\*)(.*?)\1/g,
				r: "<strong>$2</strong>"
			}, {
				p: /(\*)(.*?)\1/g,
				r: "<em>$2</em>"
			}, {
				p: /\[(.*?)\]\((\S+)\)/g,
				r: '<a href="$2" title="$1" rel="noopener noreferrer" target="_blank">$1</a>'
			}];
			var sResult = sInput.trim();
			for (var i = 0; i < aRules.length; i++) {
				sResult = sResult.replace(aRules[i].p, aRules[i].r);
			}
			return sResult;
		},
		fnSetMarkdownGuide: function () {
			var oMarkdownHtml = this.getView().byId("htmlMarkdown");
			/* eslint-disable sap-no-hardcoded-url */
			var sContent =
				"<div class='sapMPanel sapUiResponsiveMargin'><h3>Hints</h3><ul><li>Italic: *Italic* &#8594; <em>Italic</em></li><li>Bold: **Bold** &#8594; <strong>Bold</strong></li><li>Bold + Italic: ***Bold + Italic*** &#8594; <em><strong>Bold + Italic</strong></em></li><li>Link: [Bosch](https://www.bosch.com/) &#8594; <a href='https://www.bosch.com' title='Bosch' rel='noopener noreferrer' target='_blank'>Bosch</a></li></ul></div>";
			oMarkdownHtml.setContent(sContent);
		},
		fnGenerateEntryPath: function (sLanguage, iIndex) {
			var sSystemAlias = "PXG_UIB_L_TRU";
			if (iIndex > 0) {
				var iRowIndex = iIndex + 1;
				sSystemAlias += iRowIndex.toString();
			}
			return "/ZDynamicTextSet(SAP__Origin='LOCAL_PGW',Sequence='" + sLanguage + "',SystemAlias='" + sSystemAlias + "')";
		},
		fnGenerateEntry: function (sLanguage, sMessage, sNotificationType, iIndex) {
			var sSystemAlias = "PXG_UIB_L_TRU";
			if (iIndex > 0) {
				var iRowIndex = iIndex + 1;
				sSystemAlias += iRowIndex.toString();
			}
			return {
				SAP__Origin: "LOCAL_PGW",
				Sequence: sLanguage,
				SystemAlias: sSystemAlias,
				Value: sNotificationType,
				Task_Desc: sMessage
			};
		},
		onSavePress: function () {
			var iMaxRow = 4;
			var iMessageFieldLength = 256;
			var oViewModel = this.getModel("viewModel");
			var sEnglishMessage = oViewModel.getProperty("/EnglishMessage");
			var sNewEnglishMessage = oViewModel.getProperty("/NewEnglishMessage");
			var sGermanMessage = oViewModel.getProperty("/GermanMessage");
			var sNewGermanMessage = oViewModel.getProperty("/NewGermanMessage");
			var sNotificationType = oViewModel.getProperty("/NotificationType").toString();
			var sNewNotificationType = oViewModel.getProperty("/NewNotificationType").toString();
			var fnSplitString = function (sInput, iRow) {
				var aResult = new Array(iRow);
				for (var i = 0, o = 0; i < iRow; ++i, o += iMessageFieldLength) {
					aResult[i] = sInput.substr(o, iMessageFieldLength);
				}
				return aResult;
			};
			oViewModel.setProperty("/Busy", true);
			this.oModel.setDeferredGroups(["updateMessages"]);
			if (sNewEnglishMessage !== sEnglishMessage || sNotificationType !== sNewNotificationType) {
				var aEnglishMessage = fnSplitString(sNewEnglishMessage, iMaxRow);
				var aNotificationType = fnSplitString(sNewNotificationType, iMaxRow);
				for (var j = 0; j < iMaxRow; j++) {
					this.oModel.update(this.fnGenerateEntryPath("EN", j), this.fnGenerateEntry("EN", aEnglishMessage[j], aNotificationType[j], j), {
						groupId: "updateMessages"
					});
				}
			}
			if (sNewGermanMessage !== sGermanMessage || sNotificationType !== sNewNotificationType) {
				var aGermanMessage = fnSplitString(sNewGermanMessage, iMaxRow);
				var aNotificationType = fnSplitString(sNewNotificationType, iMaxRow);
				for (var k = 0; k < iMaxRow; k++) {
					this.oModel.update(this.fnGenerateEntryPath("DE", k), this.fnGenerateEntry("DE", aGermanMessage[k], aNotificationType[k], k), {
						groupId: "updateMessages"
					});
				}
			}
			this.oModel.submitChanges({
				groupId: "updateMessages",
				success: jQuery.proxy(this.fnUpdateMessagesSuccessHandler, this),
				error: jQuery.proxy(this.fnUpdateMessagesErrorHandler, this)
			});
		},
		fnUpdateMessagesSuccessHandler: function (oData) {
			this.fnLoadDefaultMessages();
			MessageToast.show(this.getModel("i18n").getProperty("custom.central.dynamicText.updateMessagesSuccessfully"));
		},
		fnUpdateMessagesErrorHandler: function (oError) {
			Log.error(oError);
			MessageToast.show(this.getModel("i18n").getProperty("custom.central.dynamicText.updateMessagesFailed"));
		},
		fnHandleLiveChange: function (oEvent) {
			var oHtml;
			var sInputId = oEvent.getSource().getId();
			var sNewValue = oEvent.getParameter("newValue");
			if (sInputId.indexOf("inputEnglish") !== -1) {
				oHtml = this.getView().byId("htmlEnglish");
			} else if (sInputId.indexOf("inputGerman") !== -1) {
				oHtml = this.getView().byId("htmlGerman");
			}
			if (sNewValue.length > 0) {
				oHtml.setContent(this.fnEncodeMessage(sNewValue));
			}
		},
		fnHandleMaxLength: function () {
			var iMaxLength = 1024;
			var oInputEnglish = this.getView().byId("inputEnglish");
			var oInputGerman = this.getView().byId("inputGerman");
			oInputEnglish.attachBrowserEvent("focusin", function (oEvent) {
				oEvent.target.maxLength = iMaxLength;
			});
			oInputGerman.attachBrowserEvent("focusin", function (oEvent) {
				oEvent.target.maxLength = iMaxLength;
			});
		},
		fnHandleNotificationType: function () {
			var oNotificationType = this.getView().byId("notificationType");
			var oViewModel = this.getModel("viewModel");
			var iNotificationIndex = oNotificationType.getSelectedIndex();
			oViewModel.setProperty("/NewNotificationType", iNotificationIndex);
		},
		onResetPress: function () {
			var oViewModel = this.getModel("viewModel");
			var sEnglishMessage = oViewModel.getProperty("/EnglishMessage");
			var sGermanMessage = oViewModel.getProperty("/GermanMessage");
			var iNotificationType = oViewModel.getProperty("/NotificationType");
			oViewModel.setProperty("/NewEnglishMessage", sEnglishMessage);
			oViewModel.setProperty("/NewGermanMessage", sGermanMessage);
			oViewModel.setProperty("/NewNotificationType", iNotificationType);
		}

	});
});