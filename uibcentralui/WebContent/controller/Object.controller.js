sap.ui.define([
	"sap/base/Log",
	"sap/base/security/encodeURL",
	"sap/base/strings/formatMessage",
	"sap/m/Bar",
	"sap/m/Button",
	"sap/m/Column",
	"sap/m/ColumnListItem",
	"sap/m/Dialog",
	"sap/m/FlexBox",
	"sap/m/Image",
	"sap/m/Label",
	"sap/m/LabelDesign",
	"sap/m/Link",
	"sap/m/MessageBox",
	"sap/m/MessageToast",
	"sap/m/ObjectIdentifier",
	"sap/m/Table",
	"sap/m/Text",
	"sap/m/Title",
	"sap/m/Toolbar",
	"sap/m/ToolbarSpacer",
	"sap/m/UploadCollectionParameter",
	"sap/ui/base/ManagedObject",
	"sap/ui/core/Fragment",
	"sap/ui/core/HTML",
	"sap/ui/core/Icon",
	"sap/ui/core/routing/History",
	"sap/ui/core/UIComponent",
	"sap/ui/Device",
	"sap/ui/layout/form/FormElement",
	"sap/ui/layout/HorizontalLayout",
	"sap/ui/layout/ResponsiveFlowLayoutData",
	"sap/ui/model/json/JSONModel",
	"com/bosch/uib/rb0g/uib_central_ui/control/PDFViewer",
	"com/bosch/uib/rb0g/uib_central_ui/controller/BaseController",
	"com/bosch/uib/rb0g/uib_central_ui/util/Configuration",
	"com/bosch/uib/rb0g/uib_central_ui/util/ConfirmationDialogManager",
	"com/bosch/uib/rb0g/uib_central_ui/util/EmailHelper",
	"com/bosch/uib/rb0g/uib_central_ui/util/EmployeeCard",
	"com/bosch/uib/rb0g/uib_central_ui/util/Formatter",
	"com/bosch/uib/rb0g/uib_central_ui/util/GoogleAnalytics"
], function (
	Log,
	encodeURL,
	formatMessage,
	Bar,
	Button,
	Column,
	ColumnListItem,
	Dialog,
	FlexBox,
	Image,
	Label,
	LabelDesign,
	Link,
	MessageBox,
	MessageToast,
	ObjectIdentifier,
	Table,
	Text,
	Title,
	Toolbar,
	ToolbarSpacer,
	UploadCollectionParameter,
	ManagedObject,
	Fragment,
	HTML,
	Icon,
	History,
	UIComponent,
	Device,
	FormElement,
	HorizontalLayout,
	ResponsiveFlowLayoutData,
	JSONModel,
	PDFViewer,
	BaseController,
	Configuration,
	ConfirmationDialogManager,
	EmailHelper,
	EmployeeCard,
	Formatter,
	GoogleAnalytics
) {
	"use strict";

	return BaseController.extend("com.bosch.uib.rb0g.uib_central_ui.controller.Object", {

		encodeURL: encodeURL,
		formatMessage: formatMessage,
		oConfirmationDialogManager: ConfirmationDialogManager,
		bIsIOS: Device.os.ios || (Device.os.macintosh && Device.support.orientation),

		onInit: function () {
			this.fnNavigateFromQuickAccess();
			this.oConfig = this.getModel("config").getData();
			if (this.oConfig.noStartupParameters) {
				return;
			}

			this.oConfig = this.getModel("config").getData();
			this.oCentralModel = this.getModel("central");
			this.oTaskProcessingModel = this.getModel("taskProcessing");
			this.oGoogleAnalytics = new GoogleAnalytics(this.oConfig.viewMode);

			this.fnAddCustomHeader();
			this.fnInitializeErrorTracking();
			this.fnInitializeMsalSignIn();
			this.fnInitializeSettingsModel();
			this.fnLoadData();

			this.fnAddCustomStyles();
		},
		onAfterRendering: function () {
			this.fnUpdateExpertViewHeight();
		},
		/* Navigate to external Semantic Object */
		fnNavigateToExternal: function (sAction, oParams) {
			sap.ushell.Container.getServiceAsync("CrossApplicationNavigation").then(function (oService) {
				oService.toExternal({
					target: {
						semanticObject: "WorkflowTask",
						action: sAction
					},
					params: oParams
				});
			});
		},
		/* Check navigate from Quick Access */
		fnNavigateFromQuickAccess: function () {
			var aTargets = [
				"#WorkflowTask-displayCentralDetail",
				"#WorkflowTask-displayCentralFooter"
			];
			var sCurrentHash = window.location.hash;
			for (var i = 0; i < aTargets.length; i++) {
				if (sCurrentHash.indexOf(aTargets[i]) !== -1) {
					var sAction = "displayUIB";
					var oParams = {
						allItems: true
					};
					this.fnNavigateToExternal(sAction, oParams);
				}
			}
		},
		/* Add Custom Header */
		fnAddCustomHeader: function () {
			var iTimezone = -(new Date().getTimezoneOffset() / 60);
			var sUserEmail = sap.ushell.Container ? sap.ushell.Container.getUser().getEmail() : "";
			this.oCentralModel.setHeaders({
				Timezone: iTimezone,
				"User-Email": sUserEmail
			});
			this.oTaskProcessingModel.setHeaders({
				"User-Email": sUserEmail
			});
		},
		/* Error Tracking */
		fnInitializeErrorTracking: function () {
			this.oCentralModel.attachRequestFailed(jQuery.proxy(this.fnTrackServiceErrors, this));
			this.oTaskProcessingModel.attachRequestFailed(jQuery.proxy(this.fnTrackServiceErrors, this));
		},
		fnTrackServiceErrors: function (oData) {
			var oParameters = oData.getParameters();
			this.oGoogleAnalytics.handleErrorResponse(oParameters);
		},
		fnDetachErrorTracking: function () {
			this.oCentralModel.detachRequestFailed(jQuery.proxy(this.fnTrackServiceErrors, this));
			this.oTaskProcessingModel.detachRequestFailed(jQuery.proxy(this.fnTrackServiceErrors, this));
		},
		/* Settings Model */
		fnInitializeSettingsModel: function () {
			var bReplaceDetails = this.oConfig.openMode === "replaceDetails" ? true : false;
			var bCustomFooter = this.oConfig.CustomFooter;
			var oSettingsModel = new JSONModel({
				commentsCount: 0,
				attachmentsCount: 0,
				objectsCount: 0,
				ObjectsTab: !Device.system.phone,
				FeedbackTab: false,
				AddAttachments: false,
				GroupAttachments: false,
				MultipleFilesUpload: this.oConfig.viewMode.multipleFilesUpload,
				enableFooter: bReplaceDetails || bCustomFooter,
				enableApproveReject: true,
				approve: {
					visible: false
				},
				reject: {
					visible: false
				},
				forward: {
					visible: false
				},
				customForward: {
					visible: false
				},
				request: {
					visible: false
				},
				open: {
					visible: false
				},
				share: {
					visible: false
				},
				send: {
					visible: false
				},
				reply: {
					visible: false
				},
				sendBack: {
					visible: false
				},
				addApproverAfter: {
					visible: false
				},
				addApproverBefore: {
					visible: false
				},
				markAsProcessed: {
					visible: false
				},
				myaChatbot: {
					visible: false
				},
				more: {
					visible: false
				},
				viewSc: {
					visible: this.oConfig.viewMode.ppmGrSystem
				},
				stopGr: {
					visible: this.oConfig.viewMode.ppmGrSystem
				},
				sourceOnly: {
					flag: ""
				},
				requestMode: "",
				currentDecision: "",
				requiredComments: false,
				isOutBox: this.oConfig.viewMode.outbox,
				agents: [],
				currentSelectedUserId: "",
				currentSelectedUserName: "",
				editAccountingTableUrl: ""
			});
			this.setModel(oSettingsModel, "settings");
		},
		fnUpdateSettingsModel: function () {
			var oSettingsModel = this.getModel("settings");
			var oDetail = this.getModel("detail").getData();
			var oAdditionalDetail = this.getModel("additionalDetail").getData();
			var oSettings = this.getModel("settings").getData();
			oSettingsModel.setProperty("/commentsCount", oDetail.WorklistSupports.NumberOfComments);
			oSettingsModel.setProperty("/attachmentsCount", oDetail.WorklistSupports.NumberOfAttachments);
			oSettingsModel.setProperty("/objectsCount", oDetail.WorklistSupports.NumberOfObjects);
			oSettingsModel.setProperty("/forward/visible", oDetail.WorklistSupports.Forward);
			oSettingsModel.setProperty("/reply/visible", oDetail.WorklistSupports.Reply);
			oSettingsModel.setProperty("/myaChatbot/visible", this.oConfig.viewMode.apmSystem);
			oSettingsModel.setProperty("/enableApproveReject", !oDetail.WorklistSupports.HideApproveRejectButton);
			oSettingsModel.setProperty("/editAccountingTableUrl", oDetail.WorklistSupports.URL_WF06);
			oSettingsModel.setProperty("/GroupAttachments", oDetail.WorklistSupports.GroupAttachments);
			oSettingsModel.setProperty("/MimeType", oDetail.WorklistSupports.CustomField1);
			oSettingsModel.setProperty("/MaximumFileSize", parseInt(oDetail.WorklistSupports.CustomField2, 10));
			if (oDetail.WorklistSupports.FeedBackUrl) {
				oSettingsModel.setProperty("/FeedbackTab", true);
			}
			if (oSettings.forward.visible || oSettings.customForward.visible || oSettings.request.visible) {
				oSettingsModel.setProperty("/more/visible", true);
			}
			if (this.oConfig.viewMode.ppmGrSystem) {
				oSettingsModel.setProperty("/viewShoppingCartUrl", oDetail.WorklistSupports.URL_WF06);
			}
			oSettingsModel.setProperty("/AddAttachments", oAdditionalDetail.TaskSupports.AddAttachments);
			oSettingsModel.setProperty("/share/visible", true);
			if (this.fnEnableOpenTaskButton(oAdditionalDetail)) {
				oSettingsModel.setProperty("/open/visible", true);
			}
			this.fnHandleDecisionButtonsState(oDetail.WorklistSupports.MessageType);
			this.fnHandleSendBackButtonState();
			this.fnHandleEditAccountingTable();
		},
		fnLoadData: function () {
			this.oGoogleAnalytics.startTracking("Information Tab");
			var oDetailDeferred = this.fnInitializeDetailModel();
			var oAdditionalDetailDeferred = this.fnInitializeAdditionalDetailModel();
			var fnParseData = function () {
				this.fnUpdateSettingsModel();
				this.fnCreateHeaderComponent();
				this.fnCreateDescriptionComponent();
				this.fnUpdateMessageStrip();
				this.oGoogleAnalytics.setAdditionalDetail(this.getModel("additionalDetail").getData());
				this.oGoogleAnalytics.endTracking("Information Tab");
			};
			jQuery.when(oDetailDeferred, oAdditionalDetailDeferred).done(jQuery.proxy(fnParseData, this));
		},
		fnUpdateDecisionSettings: function (sPath, oDecision, bVisible) {
			var oSettingsModel = this.getModel("settings");
			oSettingsModel.setProperty("/" + sPath + "/decisionKey", oDecision.DecisionKey);
			oSettingsModel.setProperty("/" + sPath + "/decisionText", oDecision.DecisionText);
			oSettingsModel.setProperty("/" + sPath + "/commentMandatory", oDecision.CommentMandatory);
			oSettingsModel.setProperty("/" + sPath + "/nature", oDecision.Nature);
			oSettingsModel.setProperty("/" + sPath + "/visible", bVisible);
		},
		/* Update Source Only settings */
		fnUpdateSourceOnlySettings: function (oDecision) {
			var sKey = oDecision.DecisionText;
			if (sKey.indexOf("SOURCEONLYBUTTON") !== -1) {
				var oSettingsModel = this.getModel("settings");
				var sFlag = sKey.split("_")[1];
				oSettingsModel.setProperty("/sourceOnly/flag", sFlag);
			}
		},
		/* Detail Model */
		fnInitializeDetailModel: function () {
			var oDeferred = jQuery.Deferred();
			var bSemiRequest = this.oConfig.viewMode.semiRequest;
			var bSingleRequest = this.oConfig.viewMode.singleRequest;
			var aModelNames = ["detail"];
			var sPrefix = "/WorklistSet(SystemAlias='" + this.oConfig.SystemAlias + "',TaskId='" + this.oConfig.TaskType + "',InstanceID='" +
				this.oConfig.WI_ID + "',IsOutBox=" + this.oConfig.viewMode.outbox + ")/";
			var aPaths = [
				"/WorklistSet(SystemAlias='" + this.oConfig.SystemAlias + "',TaskId='" + this.oConfig.TaskType + "',InstanceID='" + this.oConfig.WI_ID +
				"',IsOutBox=" + this.oConfig.viewMode.outbox + ")"
			];
			var aUrlParameters = [""];
			if (bSemiRequest) {
				aUrlParameters[0] = {
					$expand: "FormDataSet,TableDataSet"
				};
			} else if (bSingleRequest) {
				aUrlParameters[0] = {
					$expand: "FormDataSet,TableDataSet,CommentSet,AttachmentSet"
				};
			} else {
				aModelNames.push("formData", "tableData");
				aPaths.push(sPrefix + "FormDataSet", sPrefix + "TableDataSet");
				aUrlParameters.push("", "");
			}
			if (this.oConfig.CustomFooter) {
				aModelNames.push("customDecisionButtons");
				aPaths.push("/DecisionOptions");
				aUrlParameters.push({
					SAP__Origin: "'" + this.oConfig.SystemAlias + "'",
					InstanceID: "'" + this.oConfig.WI_ID + "'",
					SystemAlias: "'" + this.oConfig.SystemAlias + "'",
					TaskId: "'" + this.oConfig.TaskType + "'"
				});
			}
			var fnSuccessCallback = function (oData) {
				var bUpdated = false;
				var oSettingsModel = this.getModel("settings");
				if (oData.hasOwnProperty("__batchResponses") && oData.__batchResponses.length > 0) {
					for (var i = 0; i < oData.__batchResponses.length; i++) {
						var oStatusResponse = oData.__batchResponses[i];
						if (oStatusResponse.hasOwnProperty("data") && oStatusResponse.statusCode >= 200 && oStatusResponse.statusCode < 300) {
							if (bSemiRequest && !bUpdated) {
								var oFormDataModel = new JSONModel(oStatusResponse.data.FormDataSet);
								var oTableDataModel = new JSONModel(oStatusResponse.data.TableDataSet);
								this.setModel(oFormDataModel, "formData");
								this.setModel(oTableDataModel, "tableData");
								bUpdated = true;
							}
							if (bSingleRequest && !bUpdated) {
								var oCommentsModel = new JSONModel(oStatusResponse.data.CommentSet.results);
								var oAttachmentsModel = new JSONModel(oStatusResponse.data.AttachmentSet.results);
								var oFormDataModel = new JSONModel(oStatusResponse.data.FormDataSet);
								var oTableDataModel = new JSONModel(oStatusResponse.data.TableDataSet);
								this.setModel(oCommentsModel, "comments");
								this.setModel(oAttachmentsModel, "attachments");
								this.setModel(oFormDataModel, "formData");
								this.setModel(oTableDataModel, "tableData");
								bUpdated = true;
							}
							if (aModelNames[i] === "customDecisionButtons") {
								var aButtons = oStatusResponse.data.results;
								for (var j = 0; j < aButtons.length; j++) {
									if (aButtons[j].Nature === "FORWARD") {
										oSettingsModel.setProperty("/customForward/visible", true);
									}
									if (aButtons[j].Nature === "REQUEST-INFORMATION") {
										oSettingsModel.setProperty("/request/visible", this.fnGetRequestInformationButtonVisibility());
									}
									if (aButtons[j].Nature === "SEND-BACK") {
										aButtons[j].DecisionKey = "0003";
										aButtons[j].DecisionText = "Send Back";
										this.fnUpdateDecisionSettings("sendBack", aButtons[j], false);
										oSettingsModel.setProperty("/sendBack/text", aButtons[j].DecisionText);
										oSettingsModel.setProperty("/sendBack/visible", true);
									}
									if (aButtons[j].Nature === "ADD-APPROVER-AFTER") {
										this.fnUpdateDecisionSettings("addApproverAfter", aButtons[j], true);
										oSettingsModel.setProperty("/addApproverAfter/text", aButtons[j].DecisionText);
										oSettingsModel.setProperty("/more/visible", true);
									}
									if (aButtons[j].Nature === "ADD-APPROVER-BEFORE") {
										this.fnUpdateDecisionSettings("addApproverBefore", aButtons[j], true);
										oSettingsModel.setProperty("/addApproverBefore/text", aButtons[j].DecisionText);
										oSettingsModel.setProperty("/more/visible", true);
									}
								}
								var oCustomDecisionButtonsModel = new JSONModel(aButtons);
								this.setModel(oCustomDecisionButtonsModel, aModelNames[i]);
							} else {
								var oDetailModel = new JSONModel(oStatusResponse.data);
								this.setModel(oDetailModel, aModelNames[i]);
							}
						}
					}
				}
				oDeferred.resolve();
			};
			var fnErrorCallback = function (oError) {
				this.oDataRequestFailed(this.oCentralModel, oError);
			};
			this.oDataBatch({
				aPaths: aPaths,
				aUrlParameters: aUrlParameters,
				sMethod: "GET",
				sBatchGroupId: "detail",
				numberOfRequests: aPaths.length,
				fnSuccessCallback: jQuery.proxy(fnSuccessCallback, this),
				fnErrorCallback: jQuery.proxy(fnErrorCallback, this)
			}, this.oCentralModel);
			return oDeferred.promise();
		},
		/* Additional Detail Model */
		fnInitializeAdditionalDetailModel: function () {
			var oDeferred = jQuery.Deferred();
			var aModelNames = ["additionalDetail", "decisionButtons"];
			var aPaths = ["/TaskCollection(SAP__Origin='" + this.oConfig.SystemAlias + "',InstanceID='" + this.oConfig.WI_ID + "')",
				"/DecisionOptions"
			];
			var aUrlParameters = ["", {
				SAP__Origin: "'" + this.oConfig.SystemAlias + "'",
				InstanceID: "'" + this.oConfig.WI_ID + "'",
				SystemAlias: "'" + this.oConfig.SystemAlias + "'",
				TaskId: "'" + this.oConfig.TaskType + "'"
			}];
			var fnSuccessCallback = function (oData) {
				if (oData.hasOwnProperty("__batchResponses") && oData.__batchResponses.length > 0) {
					for (var i = 0; i < oData.__batchResponses.length; i++) {
						var oStatusResponse = oData.__batchResponses[i];
						if (oStatusResponse.hasOwnProperty("data") && oStatusResponse.statusCode >= 200 && oStatusResponse.statusCode < 300) {
							if (i === 0) {
								var oAdditionalDetailModel = new JSONModel(oStatusResponse.data);
								this.setModel(oAdditionalDetailModel, aModelNames[i]);
							}
							if (i === 1) {
								var oSettingsModel = this.getModel("settings");
								var aButtons = oStatusResponse.data.results;
								if (this.oConfig.SystemAlias !== "PEI011_UIB_L_TRU") {
									for (var j = 0; j < aButtons.length; j++) {
										if (aButtons[j].Nature === "POSITIVE") {
											if (this.oConfig.viewMode.apmSystem && this.oConfig.TaskType === "TS96007914") {
												this.fnUpdateDecisionSettings("approve", aButtons[j], false);
												oSettingsModel.setProperty("/send/text", aButtons[j].DecisionText);
												oSettingsModel.setProperty("/send/visible", true);
											} else if (this.oConfig.viewMode.ppmGrSystem) {
												this.fnUpdateDecisionSettings("approve", aButtons[j], false);
											} else {
												this.fnUpdateDecisionSettings("approve", aButtons[j], true);
											}
										} else if (aButtons[j].Nature === "NEGATIVE") {
											if (this.oConfig.viewMode.ppmGrSystem) {
												this.fnUpdateDecisionSettings("reject", aButtons[j], false);
											} else {
												this.fnUpdateDecisionSettings("reject", aButtons[j], true);
											}
										} else if (aButtons[j].DecisionKey === "SendBack") {
											this.fnUpdateDecisionSettings("sendBack", aButtons[j], false);
											oSettingsModel.setProperty("/sendBack/text", aButtons[j].DecisionText);
											oSettingsModel.setProperty("/sendBack/visible", true);
											oSettingsModel.setProperty("/more/visible", true);
										} else if (aButtons[j].DecisionKey === "MARK_AS_PROCESSED") {
											oSettingsModel.setProperty("/markAsProcessed/enabled", true);
											oSettingsModel.setProperty("/markAsProcessed/visible", true);
										}
										if (this.oConfig.SystemAlias === "WORKON_UIB_L") {
											this.fnUpdateSourceOnlySettings(aButtons[j]);
										}
									}
								}
								var oDecisionButtonsModel = new JSONModel(aButtons);
								this.setModel(oDecisionButtonsModel, aModelNames[i]);
							}
						}
					}
				}
				oDeferred.resolve();
			};
			var fnErrorCallback = function (oError) {
				this.oDataRequestFailed(this.oTaskProcessingModel, oError);
			};
			this.oDataBatch({
				aPaths: aPaths,
				aUrlParameters: aUrlParameters,
				sMethod: "GET",
				sBatchGroupId: "additionalDetail",
				numberOfRequests: aPaths.length,
				fnSuccessCallback: jQuery.proxy(fnSuccessCallback, this),
				fnErrorCallback: jQuery.proxy(fnErrorCallback, this)
			}, this.oTaskProcessingModel);
			return oDeferred.promise();
		},
		/* Add Custom Styles */
		fnAddCustomStyles: function () {
			this.fnSetShellAppTitle();
			this.fnAddCustomClassForLoadingIndicator();
			this.fnAddCustomClassForIconTabBarContent();
			this.fnHideFooter();
		},
		/* Update Expert View height */
		fnUpdateExpertViewHeight: function () {
			var aScrollElements = $(".sapMPageEnableScrolling").control();
			if (!this.oConfig.viewMode.expert || aScrollElements.length === 0) {
				return;
			}
			for (var i = 0; i < aScrollElements.length; i++) {
				var oScrollElement = aScrollElements[i];
				var sScrollElementId = oScrollElement.getId();
				if (sScrollElementId.indexOf("mainPage") !== -1) {
					$("#" + sScrollElementId + "-cont").css("height", "0");
					setTimeout(function () {
						$("#" + sScrollElementId + "-cont").css("height", "100%");
					}, 300);
					return;
				}
			}
		},
		fnSetShellAppTitle: function () {
			var sTitle;
			if (this.oConfig.viewMode.outbox) {
				sTitle = this.getResourceBundle().getText("SHELL_TITLE_UIB_OUTBOX");
				sap.ui.getCore().byId("shellAppTitle").setText(sTitle);
				document.title = sTitle;
			}
			if (!this.oConfig.viewMode.outbox && !this.oConfig.viewMode.expert) {
				sTitle = this.getResourceBundle().getText("SHELL_TITLE_UIB");
				sap.ui.getCore().byId("shellAppTitle").setText(sTitle);
				document.title = sTitle;
			}
		},
		fnAddCustomClassForLoadingIndicator: function () {
			var oHeaderArea = this.byId("headerContainer");
			if (oHeaderArea) {
				oHeaderArea.addStyleClass("customHeaderArea");
				var sBreakWordClass = this.oConfig.viewMode.breakWordCustomHeader ? "breakWord" : "breakAll";
				oHeaderArea.addStyleClass(sBreakWordClass);
			}
		},
		fnAddCustomClassForIconTabBarContent: function () {
			var oIconTabBarMulti = this.byId("idIconTabBarMulti");
			if (oIconTabBarMulti) {
				oIconTabBarMulti.addStyleClass("customIconTabBar");
			}
		},
		fnHideFooter: function (bForceHide) {
			var aFooterElements = $(".sapMPageFooter").control();
			if (aFooterElements.length === 0) {
				return;
			}
			var sDisplayStyle = bForceHide ? "none" : (this.oConfig.CustomFooter ? "none" : "");
			for (var i = 0; i < aFooterElements.length; i++) {
				var oFooterElement = aFooterElements[i];
				var sFooterElementId = oFooterElement.getId();
				if (sFooterElementId.indexOf("mainPage") !== -1) {
					var oFooter = oFooterElement.getFooter();
					var sId = oFooter.getId();
					$("#" + sId).parent().css("display", sDisplayStyle);
					return;
				}
			}
		},
		fnClearHideFooter: function () {
			var aFooterElements = $(".sapMPageFooter").control();
			if (aFooterElements.length === 0) {
				return;
			}
			for (var i = 0; i < aFooterElements.length; i++) {
				var oFooterElement = aFooterElements[i];
				var sFooterElementId = oFooterElement.getId();
				if (sFooterElementId.indexOf("mainPage") !== -1) {
					var oFooter = oFooterElement.getFooter();
					var sId = oFooter.getId();
					$("#" + sId).parent().css("display", "");
					return;
				}
			}
		},
		/* Information tab */
		fnCreateHeaderComponent: function () {
			if (this.byId("ObjectHeader")) {
				return;
			}
			var that = this;
			var oView = this.getView();
			var oContainer = oView.byId("headerContainer");
			Fragment.load({
				id: oView.getId(),
				name: this.oConfig.fragments.header
			}).then(function (oFragment) {
				oContainer.addItem(oFragment);
				that.fnAddGsPromotionLogo();
			});
			this._setBusyIndicatorOnDetailControls(oContainer, false);
		},
		fnAddGsPromotionLogo: function () {
			if (!this.oConfig.viewMode.gsPromotionSystem) {
				return;
			}
			var oView = this.getView();
			var sHeight = Device.system.phone ? "30px" : "40px";
			var sGsLogoUrl = jQuery.sap.getModulePath("com.bosch.uib.rb0g.uib_central_ui", "/assets/gs.png");
			this.byId("headerContainer").addItem(new FlexBox(oView.createId("gsLogoContainer"), {
				alignItems: "Center",
				justifyContent: "Center"
			}));
			this.byId("gsLogoContainer").addStyleClass("sapUiTinyMargin");
			this.byId("gsLogoContainer").addItem(new Image({
				src: sGsLogoUrl,
				height: sHeight
			}));
		},
		fnCreateDescriptionComponent: function () {
			var oFormData = this.getModel("formData").getData();
			var oTableData = this.getModel("tableData").getData();
			this.fnDisplayFormData(oFormData);
			this.fnDisplayTableData(oTableData);
			if (this.oConfig.SystemAlias === "IGPM_UIB_L") {
				this.fnInitializeCommentsModel();
			}
			if (this.oConfig.viewMode.apmSystem || this.oConfig.viewMode.pdfViewerSystem) {
				var oDetail = this.getModel("detail").getData();
				if (oDetail.WorklistSupports.CustomAttributeData) {
					var sAttachmentType = this.oConfig.viewMode.apmSystem ? "APM_INVOICE" : "PDF_VIEWER";
					this.fnHandlePdfViewer(sAttachmentType);
				}
			}
		},
		fnDisplayFormData: function (aCustomAttributeData) {
			var oCustomFormContainer = this.byId("customAttributesContainer");
			var sValue, sUrl;
			var aCustomAttributeElements = [];
			if (aCustomAttributeData.results) {
				for (var i = 0; i < aCustomAttributeData.results.length; i++) {
					var oData = aCustomAttributeData.results[i];
					var sLabel = oData.Label;
					var sKeyName = oData.KeyName;
					var sFieldType = oData.FieldType;
					var sFieldValue = oData.FieldValue;
					var sUnit = oData.Unit;
					if (this.oConfig.viewMode.apmSystem && (sFieldValue.indexOf("?NavigationTarget=navurl://") !== -1 || sKeyName === "LINK")) {
						jQuery.proxy(this.fnBuildCycleHistoryFormElement(oCustomFormContainer, sLabel, sFieldValue), this);
						continue;
					}
					if (this.oConfig.viewMode.iSourceSystem && sKeyName === "MoreDetails") {
						sUrl = this.fnGenerateMoreDetailUrl(sUnit);
						jQuery.proxy(this.fnBuildMoreDetailFormElement(oCustomFormContainer, sKeyName, sLabel, sFieldValue, sUrl), this);
						continue;
					}
					if (sKeyName === "LINK" || sKeyName === "WEB-LINK") {
						var sLinkLabel = this.fnGetCustomTranslationPdf("custom.info.clickhere");
						jQuery.proxy(this.fnBuildMoreDetailFormElement(oCustomFormContainer, sKeyName, sLabel, sLinkLabel, sFieldValue), this);
						continue;
					}
					if (sKeyName === "HTML") {
						jQuery.proxy(this.fnBuildHtmlFormElement(oCustomFormContainer, sLabel, sFieldValue), this);
						continue;
					}
					var oNewFormElement = new FormElement("", {});
					oNewFormElement.setLayoutData(new ResponsiveFlowLayoutData(
						"", {
							linebreak: true,
							margin: false
						}));
					var oLabel = new Label("", {
						text: sLabel,
						design: sKeyName === "BOLD" ? LabelDesign.Bold : LabelDesign.Standard
					});
					oLabel.setLayoutData(new ResponsiveFlowLayoutData("", {
						weight: 3,
						minWidth: 192
					}));
					oNewFormElement.setLabel(oLabel);
					switch (sFieldType) {
					case "DateTime":
						sValue = Formatter.fnFormatDateTime(sFieldValue);
						break;
					case "Date":
						sValue = Formatter.fnFormatDate(sFieldValue);
						break;
					case "Currency":
						sValue = Formatter.fnFormatCurrency_All(sFieldValue, sUnit, true);
						break;
					case "IPT-PERCENT":
						sValue = Formatter.fnFormatIptPercent(sFieldValue);
						break;
					case "IPT-MONEY":
						sValue = Formatter.fnFormatIptMoney(sFieldValue, sUnit);
						break;
					default:
						sValue = this.oConfig.viewMode.stripHtmlTagsSystem ? Formatter.fnStripHtmlTags(sFieldValue) : sFieldValue;
						break;
					}
					var oText = new Text("", {
						text: ManagedObject.escapeSettingsValue(sValue)
					});
					oText.setLayoutData(new ResponsiveFlowLayoutData("", {
						weight: 5
					}));
					oNewFormElement.addField(oText);
					if (oCustomFormContainer) {
						oCustomFormContainer.addFormElement(oNewFormElement);
					}
					aCustomAttributeElements.push(oNewFormElement);
				}
				var oDetail = this.getModel("detail").getData();
				if (oDetail.WorklistSupports.AttachedPDF) {
					sUrl = this.fnGenerateMoreDetailUrl();
					var sPdfLabel = this.fnGetCustomTranslationPdf("custom.info.moredetailinpdf");
					var sPdfFieldValue = " " + this.fnGetCustomTranslationPdf("custom.info.clickhere");
					jQuery.proxy(this.fnBuildMoreDetailFormElement(oCustomFormContainer, sKeyName, sPdfLabel, sPdfFieldValue, sUrl), this);
				}
			}
		},
		fnDisplayTableData: function (oData) {
			var oTable;
			for (var i = 0; i < oData.results.length; i++) {
				oTable = new Table({
					visible: false,
					headerToolbar: new Toolbar({
						content: [new Title({
								text: oData.results[i].Title,
								level: sap.ui.core.TitleLevel.H2
							}),
							new ToolbarSpacer()
						]
					}),
					growing: this.oConfig.tableGrowing,
					growingThreshold: this.oConfig.tableGrowingThreshold
				});
				oTable.attachUpdateFinished(jQuery.proxy(this.onTableUpdateFinished, this));
				this.byId("informationContainer").addItem(oTable);
				this.fnDisplayCustomTableData(oData.results[i], oTable.getId());
			}
			this._setBusyIndicatorOnDetailControls(this.byId("informationContainer"), false);
		},
		onTableUpdateFinished: function (oEvent) {
			var oSource = oEvent.getSource();
			var iItemNumber = oEvent.getParameter("total");
			var sTitleId = oSource.getHeaderToolbar().getTitleId();
			if (iItemNumber === 0) {
				oSource.setVisible(false);
			} else {
				iItemNumber = this.oConfig.viewMode.excludeLastRow ? iItemNumber - 1 : iItemNumber;
				oSource.setVisible(true);
				oSource.getHeaderToolbar().getContent().forEach(function (oContent) {
					if (oContent.getId() === sTitleId) {
						var sHeaderText = oContent.getText().split("(")[0];
						if (sHeaderText.trim()) {
							sHeaderText = sHeaderText + " (" + iItemNumber + ")";
						}
						oContent.setText(sHeaderText);
					}
				});
			}
		},
		fnBeautifyCustomTableData: function (sData) {
			var aRules = [{
				p: "\\&",
				r: "&"
			}, {
				p: "\\'",
				r: "'"
			}];
			for (var i = 0; i < aRules.length; i++) {
				sData = sData.replace(aRules[i].p, aRules[i].r);
			}
			return sData;
		},
		fnDisplayCustomTableData: function (oData, sTableName) {
			if (oData.Header.length === 0 || oData.Data.length === 0) {
				return;
			}
			var aData = JSON.parse(this.fnBeautifyCustomTableData(oData.Data));
			var aHeader = JSON.parse(this.fnBeautifyCustomTableData(oData.Header));
			var iHeaderIndex = aHeader.length === 4 ? 1 : 2;
			var aHeaders = [];
			var aRows = [];
			aHeaders = aHeader;
			if (this.oConfig.SystemAlias === "IGPM_UIB_L") {
				aHeaders.unshift(aHeader[0]);
			}
			for (var i = 0; i < aData.length; i++) {
				aRows.push(aData[i]);
				if (this.oConfig.SystemAlias === "IGPM_UIB_L") {
					aRows[i]["0"] = aData[i][iHeaderIndex];
				}
			}
			var oTable = {
				"headerDetails": aHeaders,
				"rowDetails": aRows
			};
			this.fnBuildCustomTableData(oTable, sTableName);
		},
		fnBuildCustomTableData: function (aTableData, sTableName) {
			if (this.oConfig.SystemAlias === "IGPM_UIB_L") {
				this.fnBuildCustomCommentsData(aTableData, sTableName);
			} else {
				this.fnBuildCustomTableInfo(aTableData, sTableName);
			}
		},
		fnBuildCustomTableInfo: function (aTableData, sTableName) {
			var that = this;
			var iColumnSizeLimit = Device.system.phone ? 8 : 7;
			var that = this;
			var oTable = sap.ui.getCore().byId(sTableName);
			var bIsFirstColumn = true;
			var iLastIndex = aTableData.rowDetails.length - 1;
			var bExcludeLastRow = this.oConfig.viewMode.excludeLastRow;
			if (Device.system.phone) {
				aTableData.headerDetails.unshift("0");
				aTableData.rowDetails.map(function (row) {
					row["0"] = "";
					return row;
				});
			}
			var oTableModel = new JSONModel({
				columns: aTableData.headerDetails,
				rows: aTableData.rowDetails
			});
			oTable.setModel(oTableModel);
			if (aTableData.headerDetails.length > iColumnSizeLimit) {
				oTable.attachItemPress(function (oEvent) {
					var oSelectedItem = oEvent.getParameter("listItem");
					var idx = oSelectedItem.getBindingContext().sPath.slice(-1);
					if (idx !== -1) {
						var data = oTableModel.getData();
						var oRouter = that.getOwnerComponent().getRouter();
						var oCurrentRowData = {
							header: data.columns,
							rows: data.rows[idx]
						};
						var oModelObjectDetail = new JSONModel(oCurrentRowData);
						sap.ui.getCore().setModel(oModelObjectDetail, "objectDetail");
						oRouter.navTo("objectDetail");
						that.fnHideFooter(true);
					}
				});
			}
			oTable.bindAggregation("columns", "/columns", function (index, context) {
				var inpString = index.split(/[\s-]+/);
				var lastNumber = inpString[inpString.length - 1];
				var sMinScreenWidth = lastNumber === "0" ? "Phone" : "Tablet";
				var iIndex = parseInt(context.getPath().replace("/columns/", ""), 10);
				var oColumnSettings = {
					header: new Label({
						text: context.getObject().headerValue,
						wrapping: true
					}),
					visible: iIndex < iColumnSizeLimit
				};
				if (bIsFirstColumn && Device.system.phone) {
					bIsFirstColumn = false;
					oColumnSettings.styleClass = "customHeaderColumnOnPhone";
				} else {
					oColumnSettings.minScreenWidth = sMinScreenWidth;
					oColumnSettings.demandPopin = true;
				}
				var column = new Column(oColumnSettings);
				return column;
			});
			oTable.bindItems("/rows", function (index, context) {
				var obj = context.getObject();
				var aPath = context.sPath.split("/");
				var iIndex = parseInt(aPath[aPath.length - 1], 10);
				var row = new ColumnListItem("", {
					type: aTableData.headerDetails.length > iColumnSizeLimit ? "Navigation" : "Inactive"
				});
				for (var k in obj) {
					var oText = ManagedObject.escapeSettingsValue(obj[k]);
					var cell = new Text({
						text: oText
					});
					row.addCell(cell);
				}
				if (Device.system.phone) {
					row.addStyleClass("customRowOnPhone");
				}
				if (bExcludeLastRow && iIndex === iLastIndex) {
					row.addStyleClass("customExcludeLastRow");
				}
				return row;
			});
		},
		/* Build custom comments data for iGPM */
		fnBuildCustomCommentsData: function (aTableData, sTableName) {
			var that = this;
			var iColumnSizeLimit = 8;
			var that = this;
			var oTable = this.byId(sTableName);
			var bIsFirstColumn = true;
			var oTableModel = new JSONModel({
				columns: aTableData.headerDetails,
				rows: aTableData.rowDetails
			});
			oTable.setModel(oTableModel);
			if (aTableData.headerDetails.length > iColumnSizeLimit) {
				oTable.attachItemPress(function (oEvent) {
					var oSelectedItem = oEvent.getParameter("listItem");
					var idx = oSelectedItem.getBindingContext().sPath.slice(-1);
					if (idx !== -1) {
						var data = oTableModel.getData();
						var oRouter = that.getOwnerComponent().getRouter();
						var oCurrentRowData = {
							header: data.columns,
							rows: data.rows[idx]
						};
						var oModelObjectDetail = new JSONModel(oCurrentRowData);
						sap.ui.getCore().setModel(oModelObjectDetail, "objectDetail");
						oRouter.navTo("objectDetail");
						that.fnHideFooter(true);
					}
				});
			}
			oTable.bindAggregation("columns", "/columns", function (index, context) {
				var inpString = index.split(/[\s-]+/);
				var lastNumber = inpString[inpString.length - 1];
				var sMinScreenWidth = lastNumber === "0" ? "Phone" : "Tablet";
				var iIndex = parseInt(context.getPath().replace("/columns/", ""), 10);
				if (bIsFirstColumn && Device.system.phone) {
					bIsFirstColumn = false;
					return new Column({
						visible: Device.system.phone
					});
				}
				if (!Device.system.phone && iIndex === 0) {
					return new Column({
						minScreenWidth: sMinScreenWidth,
						demandPopin: true,
						visible: false
					});
				} else {
					return new Column({
						header: new Label({
							text: context.getObject().headerValue,
							wrapping: true
						}),
						minScreenWidth: sMinScreenWidth,
						demandPopin: true,
						visible: iIndex < iColumnSizeLimit
					});
				}
			});
			oTable.bindItems("/rows", function (index, context) {
				var obj = context.getObject();
				var row = new ColumnListItem("", {
					type: aTableData.headerDetails.length > iColumnSizeLimit ? "Navigation" : "Inactive"
				});
				for (var k in obj) {
					if (k === "0") {
						row.addCell(new ObjectIdentifier({
							title: obj[k],
							titleActive: true,
							visible: Device.system.phone
						}));
					} else {
						row.addCell(new Text().setText(ManagedObject.escapeSettingsValue(obj[k])));
					}
				}
				return row;
			});
		},
		/* Handle Icon Tab Bar control */
		handleIconTabBarSelect: function (oEvent) {
			var sKey = oEvent.getParameter("key");
			var oSettings = this.getModel("settings").getData();
			var oDetail = this.getModel("detail").getData();
			if (sKey === "COMMENTS") {
				this.fnCreateCommentsComponent();
				if (oSettings.commentsCount > 0) {
					if (this.oConfig.SystemAlias === "IGPM_UIB_L") {
						this.fnDisplayCustomTableData(this.getModel("comments").getData(), "Comments_iGpm");
					} else {
						this.fnInitializeCommentsModel();
					}
				}
			} else if (sKey === "ATTACHMENTS") {
				if (oSettings.GroupAttachments) {
					this.oConfig.fragments.attachments = "com.bosch.uib.rb0g.uib_central_ui.fragments.Attachments_POE";
				}
				this.fnCreateAttachmentsComponent();
				if (oSettings.attachmentsCount > 0) {
					this.fnInitializeAttachmentsModel();
				} else {
					var oAttachmentsModel = new JSONModel([]);
					this.setModel(oAttachmentsModel, "attachments");
				}
				if (oDetail.WorklistSupports && oDetail.WorklistSupports.AddAttachments) {
					this.fnSetUploadUrl();
				}
			} else if (sKey === "OBJECTS") {
				this.fnCreateObjectsComponent();
				if (oSettings.objectsCount > 0) {
					this.fnInitializeObjectsModel();
				}
			} else if (sKey === "FEEDBACK") {
				if (oDetail.WorklistSupports && oDetail.WorklistSupports.FeedBackUrl.length > 0) {
					var sUrl = oDetail.WorklistSupports.FeedBackUrl;
					sap.m.URLHelper.redirect(sUrl, true);
				}
			}
		},
		/* Comments */
		fnCreateCommentsComponent: function () {
			if (this.byId("Comments") || this.byId("Comments_iGpm")) {
				return;
			}
			var oView = this.getView();
			var oContainer = oView.byId("commentsContainer");
			Fragment.load({
				id: oView.getId(),
				name: this.oConfig.fragments.comments
			}).then(function (oFragment) {
				oContainer.addItem(oFragment);
			});
		},
		fnInitializeCommentsModel: function () {
			var oComment;
			var oCommentsModel = this.getModel("comments");
			if (oCommentsModel) {
				return;
			}
			this.fnGetCommentsData(jQuery.proxy(function (oResults) {
				switch (this.oConfig.SystemAlias) {
				case "IGPM_UIB_L":
					oComment = JSON.parse(oResults[0].Data);
					if (oComment.length > 0) {
						var oSettingsModel = this.getModel("settings");
						oSettingsModel.setProperty("/commentsCount", oComment.length);
						oCommentsModel = new JSONModel(oResults[0]);
					}
					break;
				case "IPT_UIB_L":
				case "IPTMA_UIB_L":
					oComment = JSON.parse(oResults[0].Data);
					oCommentsModel = new JSONModel(Formatter.fnFormatIptComments(oComment.response.data[0].workflow.steps));
					break;
				default:
					oCommentsModel = new JSONModel(oResults);
				}
				this.setModel(oCommentsModel, "comments");
				this._setBusyIndicatorOnDetailControls(this.byId("commentsContainer"), false);
				this.oGoogleAnalytics.endTracking("Comments Tab");
			}, this));
		},
		fnGetCommentsData: function (fnSuccess) {
			this.oGoogleAnalytics.startTracking("Comments Tab");
			var that = this;
			var sPath, oParams;
			if (this.oConfig.SystemAlias === "IGPM_UIB_L") {
				sPath = "/JSONTable";
				oParams = {
					SAP__Origin: "'" + this.oConfig.SystemAlias + "'",
					SystemAlias: "'" + this.oConfig.SystemAlias + "'",
					InstanceID: "'" + this.oConfig.WI_ID + "'",
					TaskId: "'" + this.oConfig.TaskType + "'",
					IsOutBox: this.oConfig.viewMode.outbox
				};
			} else if (this.oConfig.viewMode.iptSystem) {
				sPath = "/JSONTable";
				oParams = {
					SAP__Origin: "'" + this.oConfig.SystemAlias + "'",
					SystemAlias: "'" + this.oConfig.SystemAlias + "'",
					InstanceID: "'" + this.oConfig.WI_ID + "'",
					TaskId: "'" + this.oConfig.TaskType + "'",
					IsOutBox: this.oConfig.viewMode.outbox
				};
			} else {
				sPath = "/WorklistSet(SystemAlias='" + this.oConfig.SystemAlias + "',TaskId='" + this.oConfig.TaskType + "',InstanceID='" + this
					.oConfig
					.WI_ID + "',IsOutBox=" + this.oConfig.viewMode.outbox + ")/CommentSet";
				oParams = {
					$orderby: "StartDate desc"
				};
				this._setBusyIndicatorOnDetailControls(this.byId("commentsContainer"), true);
			}
			this.oDataRead(this.oCentralModel, sPath, oParams,
				function (oData) {
					if (oData && oData.results) {
						if (fnSuccess) {
							fnSuccess(oData.results);
						}
					}
				},
				function (oError) {
					that.oDataRequestFailed(that.oCentralModel, oError);
				}
			);
		},
		/* Attachments */
		fnCreateAttachmentsComponent: function () {
			if (this.byId("Attachments") || this.byId("Attachments_iGpm")) {
				return;
			}
			var oView = this.getView();
			var oContainer = oView.byId("attachmentsContainer");
			Fragment.load({
				id: oView.getId(),
				name: this.oConfig.fragments.attachments,
				controller: this
			}).then(function (oFragment) {
				oContainer.addItem(oFragment);
			});
		},
		fnInitializeAttachmentsModel: function () {
			var oAttachmentsModel = this.getModel("attachments");
			if (oAttachmentsModel) {
				return;
			}
			this.fnGetAttachmentsData(jQuery.proxy(function (oResults) {
				oAttachmentsModel = new JSONModel(oResults);
				this.setModel(oAttachmentsModel, "attachments");
				this._setBusyIndicatorOnDetailControls(this.byId("attachmentsContainer"), false);
				this.oGoogleAnalytics.endTracking("Attachments Tab");
			}, this));
		},
		fnGetAttachmentsData: function (fnSuccess) {
			this.oGoogleAnalytics.startTracking("Attachments Tab");
			var that = this;
			var oDetail = this.getModel("detail").getData();
			var oModel, sPath;
			if (oDetail.WorklistSupports.CustomAttachmentsFlag) {
				oModel = this.oCentralModel;
				sPath = "/WorklistSet(SystemAlias='" + this.oConfig.SystemAlias + "',TaskId='" + this.oConfig.TaskType + "',InstanceID='" + this
					.oConfig
					.WI_ID + "',IsOutBox=" + this.oConfig.viewMode.outbox + ")/AttachmentSet";
			} else {
				oModel = this.oTaskProcessingModel;
				sPath = "/TaskCollection(SAP__Origin='" + this.oConfig.SystemAlias + "',InstanceID='" + this.oConfig.WI_ID + "')/Attachments";
			}
			var oParams = {
				$orderby: "CreatedAt desc"
			};
			this._setBusyIndicatorOnDetailControls(this.byId("attachmentsContainer"), true);
			this.oDataRead(oModel, sPath, oParams,
				function (oData) {
					if (oData && oData.results) {
						if (fnSuccess) {
							fnSuccess(oData.results);
						}
					}
				},
				function (oError) {
					that.oDataRequestFailed(oModel, oError);
				}
			);
		},
		fnSetUploadUrl: function () {
			var sServiceUrl, sPath;
			var oSettingsModel = this.getModel("settings");
			var oDetail = this.getModel("detail").getData();
			if (oDetail.WorklistSupports.CustomAttachmentsFlag) {
				sServiceUrl = this.oCentralModel.sServiceUrl;
				sPath = "/WorklistSet(SystemAlias='" + this.oConfig.SystemAlias + "',TaskId='" + this.oConfig.TaskType + "',InstanceID='" + this
					.oConfig
					.WI_ID + "',IsOutBox=" + this.oConfig.viewMode.outbox + ")/AttachmentSet";
			} else {
				sServiceUrl = this.oTaskProcessingModel.sServiceUrl;
				sPath = "/TaskCollection(SAP__Origin='" + this.oConfig.SystemAlias + "',InstanceID='" + this.oConfig.WI_ID + "')/Attachments";
			}
			oSettingsModel.setProperty("/UploadUrl", sServiceUrl + sPath);
		},
		onAttachmentFileSizeExceed: function (oEvent) {
			var oSettingsModel = this.getModel("settings");
			var iMaximumFileSize = oSettingsModel.getProperty("/MaximumFileSize");
			MessageToast.show(this.getResourceBundle().getText("custom.message.attachments.fileSizeExceeded", iMaximumFileSize));
		},
		onAttachmentTypeMissmatch: function (oEvent) {
			MessageToast.show(this.getResourceBundle().getText("custom.message.attachments.typeMissmatch"));
		},
		onAttachmentBeforeUploadStarts: function (oEvent) {
			var oFile = oEvent.getParameters();
			var sFileName = oEvent.getParameter("fileName");
			var iLastDot = sFileName.lastIndexOf(".");
			var sExtension = "";
			if (iLastDot !== -1) {
				sExtension = sFileName.substr(iLastDot + 1);
				sFileName = sFileName.substr(0, iLastDot);
			}
			var oSlug = new UploadCollectionParameter({
				name: "slug",
				value: encodeURIComponent(sFileName)
			});
			var oAccept = new UploadCollectionParameter({
				name: "Accept",
				value: "application/json"
			});
			oFile.addHeaderParameter(oSlug);
			oFile.addHeaderParameter(oAccept);
			if (sExtension !== "") {
				var oExtension = new UploadCollectionParameter({
					name: "extension",
					value: sExtension
				});
				oFile.addHeaderParameter(oExtension);
			}
			if (this.bBeginUpload) {
				this.aFailedFiles = [];
				this.iPendingUploadItems = oEvent.getSource().aItems.filter(function (oItem) {
					return oItem.getProperty("documentId") === "";
				}).length;
				this.bBeginUpload = false;
			}
		},
		onAttachmentChange: function (oEvent) {
			this.bBeginUpload = true;
			var oUploadCollection = oEvent.getSource();
			var oToken = new UploadCollectionParameter({
				name: "x-csrf-token",
				value: this.fnGetXsrfToken()
			});
			oUploadCollection.addHeaderParameter(oToken);
		},
		onAttachmentFileDeleted: function (oEvent) {
			var oSettingsModel = this.getModel("settings");
			var sAttachmentId = oEvent.getParameter("documentId");
			var oAttachments = this.getModel("attachments").getData();
			var oUploadCollection = this.byId("Attachments");
			this._setBusyIndicatorOnDetailControls(oUploadCollection, true);
			this.fnDeleteAttachment(sAttachmentId,
				$.proxy(function () {
					$.each(oAttachments, function (i, oAttachment) {
						if (oAttachment.ID === sAttachmentId) {
							oAttachments.splice(i, 1);
							return false;
						}
					});
					oSettingsModel.setProperty("/attachmentsCount", oAttachments.length);
					this._setBusyIndicatorOnDetailControls(oUploadCollection, false);
					this.fnUpdateAttachmentsModel(oAttachments);
					MessageToast.show(this.getResourceBundle().getText("dialog.success.attachmentDeleted"));
				}, this),
				$.proxy(function (oError) {
					this._setBusyIndicatorOnDetailControls(oUploadCollection, false);
					var sErrorText = this.getResourceBundle().getText("dialog.error.attachmentDelete");
					MessageBox.error(sErrorText);
				}, this)
			);
		},
		fnGetAttachmentsValidationMessage: function () {
			var aFileUploadFileExtensions = this.oConfig.viewMode.fileUploadFileExtensions;
			var sResult = this.getResourceBundle().getText("custom.message.attachments.cannotUploadFiles");
			if (aFileUploadFileExtensions.length > 0) {
				var sFileUploadFileExtensions = aFileUploadFileExtensions.join(", ");
				sResult = this.getResourceBundle().getText("custom.message.attachments.extensionMissmatch", sFileUploadFileExtensions);
			}
			return sResult;
		},
		onAttachmentUploadComplete: function (oEvent) {
			this.iPendingUploadItems--;
			var sErrorText = this.fnGetAttachmentsValidationMessage();
			var oAttachments = this.getModel("attachments").getData();
			var oSettingsModel = this.getModel("settings");
			var iStatus = oEvent.getParameters().getParameters().status;
			var showMessageBox = function (sText) {
				MessageBox.error(sText);
			};
			if (iStatus === 201) {
				var oFileData = jQuery.parseJSON(oEvent.getParameters().files[0].responseRaw).d;
				if (oFileData.ID) {
					if (oAttachments && oAttachments.length > 0) {
						oAttachments.unshift(oFileData);
					} else {
						oAttachments = [oFileData];
					}
					oSettingsModel.setProperty("/attachmentsCount", oAttachments.length);
					this.fnUpdateAttachmentsModel(oAttachments);
					MessageToast.show(this.getResourceBundle().getText("dialog.success.attachmentUpload"));
				} else {
					var sFileName = oEvent.getParameters().files[0].fileName;
					this.aFailedFiles.push(sFileName);
				}
			} else if (iStatus === 415) {
				var sPrefix = "custom.message.errorHandling.";
				var sKey = jQuery.parseJSON(oEvent.getParameters().files[0].responseRaw).error.message.value;
				sErrorText = this.getResourceBundle().getText(sPrefix + sKey);
				showMessageBox(sErrorText);
			}
			if (this.iPendingUploadItems === 0 && this.aFailedFiles.length > 0) {
				showMessageBox(sErrorText);
			}
		},
		onAttachmentItemPress: function (oEvent) {
			var that = this;
			var oBindingContext = oEvent.getSource().getBindingContext("attachments");
			var sFileLink = oBindingContext.getProperty("FileLink");
			if (!this.bIsIOS) {
				sap.m.URLHelper.redirect(sFileLink, true);
			} else {
				var oDialog = new Dialog({
					title: that.getResourceBundle().getText("comments.tooltip"),
					type: "Message",
					content: new Text({
						text: that.getResourceBundle().getText("custom.message.attachments.downloadAttachmentMobileDevice")
					}),
					beginButton: new Button({
						text: that.getResourceBundle().getText("XBUT_CANCEL"),
						press: function () {
							oDialog.close();
						}
					}),
					afterClose: function () {
						oDialog.destroy();
					}
				});
				oDialog.open();
			}
		},
		onAttachmentLinkPress: function (oEvent) {
			var oBindingContext = oEvent.getSource().getBindingContext("attachments");
			var sFileLink = oBindingContext.getProperty("FileLink");
			sap.m.URLHelper.redirect(sFileLink, true);
		},
		fnGetXsrfToken: function () {
			var sToken = this.getView().getModel().getHeaders()["x-csrf-token"];
			if (!sToken) {
				this.getView().getModel().refreshSecurityToken(
					function (e, o) {
						sToken = o.headers["x-csrf-token"];
					},
					function () {
						MessageBox.error("Could not get XSRF token");
					},
					false);
			}
			return sToken;
		},
		fnDeleteAttachment: function (sAttachmentId, fnSuccess, fnError) {
			var oDetail = this.getModel("detail").getData();
			var oModel, sPath;
			if (oDetail.WorklistSupports.CustomAttachmentsFlag) {
				oModel = this.oCentralModel;
				sPath = "/AttachmentSet(SystemAlias='" + this.oConfig.SystemAlias + "',TaskId='" + this.encodeURL(this.oConfig.TaskType) +
					"',InstanceID='" + this.encodeURL(this.oConfig.WI_ID) + "',ID='" + this.encodeURL(sAttachmentId) + "',IsOutBox=" + this.oConfig
					.viewMode
					.outbox + ")/$value";
			} else {
				oModel = this.oTaskProcessingModel;
				sPath = "/AttachmentCollection(SAP__Origin='" + this.encodeURL(this.oConfig.SystemAlias) + "',InstanceID='" + this.encodeURL(
					this.oConfig
					.WI_ID) + "',ID='" + this.encodeURL(sAttachmentId) + "')/$value";
			}
			this.oDataRemove(oModel, sPath, fnSuccess, fnError);
		},
		fnUpdateAttachmentsModel: function (oResults) {
			var oAttachmentsModel = new JSONModel(oResults);
			this.setModel(oAttachmentsModel, "attachments");
		},
		/* Objects */
		fnCreateObjectsComponent: function () {
			if (this.byId("RelatedObjects")) {
				return;
			}
			var oView = this.getView();
			var oContainer = oView.byId("objectsContainer");
			Fragment.load({
				id: oView.getId(),
				name: "com.bosch.uib.rb0g.uib_central_ui.fragments.RelatedObjects"
			}).then(function (oFragment) {
				oContainer.addItem(oFragment);
			});
		},
		fnInitializeObjectsModel: function () {
			var oObjectsModel = this.getModel("objects");
			if (oObjectsModel) {
				return;
			}
			this.fnGetObjectsData(jQuery.proxy(function (oResults) {
				oObjectsModel = new JSONModel(oResults);
				this.setModel(oObjectsModel, "objects");
				this._setBusyIndicatorOnDetailControls(this.byId("RelatedObjects"), false);
				this.oGoogleAnalytics.endTracking("Related Objects Tab");
			}, this));
		},
		fnGetObjectsData: function (fnSuccess) {
			this.oGoogleAnalytics.startTracking("Related Objects Tab");
			var that = this;
			var oDetail = this.getModel("detail").getData();
			var oModel, sPath;
			if (oDetail.WorklistSupports.CustomObjectsFlag) {
				oModel = this.oCentralModel;
				sPath = "/WorklistSet(SystemAlias='" + this.oConfig.SystemAlias + "',TaskId='" + this.oConfig.TaskType + "',InstanceID='" + this
					.oConfig
					.WI_ID + "',IsOutBox=" + this.oConfig.viewMode.outbox + ")/TaskObjectSet";
			} else {
				oModel = this.oTaskProcessingModel;
				sPath = "/TaskCollection(SAP__Origin='" + this.oConfig.SystemAlias + "',InstanceID='" + this.oConfig.WI_ID + "')/TaskObjects";
			}
			var oParams = {};
			this._setBusyIndicatorOnDetailControls(this.byId("RelatedObjects"), true);
			this.oDataRead(oModel, sPath, oParams,
				function (oData) {
					if (oData && oData.results) {
						if (fnSuccess) {
							fnSuccess(oData.results);
						}
					}
				},
				function (oError) {
					that.oDataRequestFailed(oModel, oError);
				}
			);
		},
		_setBusyIndicatorOnDetailControls: function (oControl, bShowBusy) {
			if (oControl) {
				var iDelay = 0;
				if (!bShowBusy) {
					iDelay = 1000;
				}
				oControl.setBusyIndicatorDelay(iDelay).setBusy(bShowBusy);
			}
		},
		onNavBack: function () {
			var sPreviousHash = History.getInstance().getPreviousHash();
			if (sPreviousHash !== undefined) {
				history.go(-1);
			} else {
				this.getRouter().navTo("object", {}, true);
			}
		},
		/* Build Cycle History attribute */
		fnBuildCycleHistoryFormElement: function (oContainer, sLabel, sValue) {
			var oValue;
			var oFormElement = new FormElement("", {});
			oFormElement.setLayoutData(new ResponsiveFlowLayoutData("", {
				linebreak: true,
				margin: false
			}));
			var oLabel = new Label("", {
				text: sLabel
			});
			oLabel.setLayoutData(new ResponsiveFlowLayoutData("", {
				weight: 3,
				minWidth: 192
			}));
			oFormElement.setLabel(oLabel);
			var fnOpenLink = function () {
				sap.m.URLHelper.redirect(sValue, true);
			};
			var oLayout = new HorizontalLayout();
			oLayout.setLayoutData(new ResponsiveFlowLayoutData("", {
				weight: 5
			}));
			if (Device.system.phone) {
				oValue = new Text("", {
					text: this.getResourceBundle().getText("custom.central.cycleHistory.warning")
				});
			} else {
				oValue = new Link("", {
					text: this.getResourceBundle().getText("custom.info.clickhere")
				});
				oValue.addEventDelegate({
					onclick: function () {
						fnOpenLink();
					}
				});
			}
			oLayout.addContent(oValue);
			oFormElement.addField(oLayout);
			oContainer.addFormElement(oFormElement);
		},
		/* Generate More Detail URL */
		fnGenerateMoreDetailUrl: function (sId) {
			var sServiceUrl = this.oCentralModel.sServiceUrl;
			var sPathPrefix = "/FileSet(SystemAlias='";
			var sPathSuffix = "',IsOutBox=" + this.oConfig.viewMode.outbox + ",NewWindow=false)/$value";
			if (sId) {
				sPathPrefix = "/AttachmentSet(SystemAlias='";
				sPathSuffix = "',IsOutBox=" + this.oConfig.viewMode.outbox + ",ID='" + this.encodeURL(sId) + "')/$value";
			}
			return window.location.origin + sServiceUrl + sPathPrefix + this.oConfig.SystemAlias + "',TaskId='" + this.oConfig.TaskType +
				"',InstanceID='" + this.oConfig.WI_ID + sPathSuffix;
		},
		/* Build More Detail form element */
		fnBuildMoreDetailFormElement: function (oContainer, sKeyName, sLabel, sFieldValue, sUrl) {
			var that = this;
			var fnOpenLink = function () {
				if (sKeyName === "WEB-LINK" && that.bIsIOS) {
					var oDialog = new Dialog({
						title: that.getResourceBundle().getText("comments.tooltip"),
						type: "Message",
						content: new Text({
							text: that.getResourceBundle().getText("custom.message.weblink.clickOnMobileDevice")
						}),
						beginButton: new Button({
							text: that.getResourceBundle().getText("XBUT_CANCEL"),
							press: function () {
								oDialog.close();
							}
						}),
						afterClose: function () {
							oDialog.destroy();
						}
					});
					oDialog.open();
				} else {
					sap.m.URLHelper.redirect(sUrl, true);
				}
			};
			var oLayout = new HorizontalLayout();
			var oFormElement = new FormElement("", {});
			oFormElement.setLayoutData(new ResponsiveFlowLayoutData("", {
				linebreak: true,
				margin: false
			}));
			var oLabel = new Label("", {
				text: sLabel
			});
			oLabel.setLayoutData(new ResponsiveFlowLayoutData("", {
				weight: 3,
				minWidth: 192
			}));
			oFormElement.setLabel(oLabel);
			var oLink = new Link("", {
				text: sFieldValue
			});
			oLink.attachPress(jQuery.proxy(fnOpenLink, this));
			oLayout.addContent(oLink);
			oLayout.setLayoutData(new ResponsiveFlowLayoutData("", {
				weight: 5
			}));
			oFormElement.addField(oLayout);
			oContainer.addFormElement(oFormElement);
		},
		/* Build HTML form element */
		fnBuildHtmlFormElement: function (oContainer, sLabel, sFieldValue) {
			var oLayout = new HorizontalLayout();
			var oFormElement = new FormElement("", {});
			oFormElement.setLayoutData(new ResponsiveFlowLayoutData("", {
				linebreak: true,
				margin: false
			}));
			var oLabel = new Label("", {
				text: sLabel
			});
			oLabel.setLayoutData(new ResponsiveFlowLayoutData("", {
				weight: 3,
				minWidth: 192
			}));
			oFormElement.setLabel(oLabel);
			var oHTML = new HTML({
				content: sFieldValue
			});
			oLayout.addStyleClass("sapMText");
			oLayout.addContent(oHTML);
			oLayout.setLayoutData(new ResponsiveFlowLayoutData("", {
				weight: 5
			}));
			oFormElement.addField(oLayout);
			oContainer.addFormElement(oFormElement);
		},
		/* Generate special attachments URL */
		fnGenerateCustomAttachmentUrl: function (sAttachmentType) {
			var sFullUrl = "";
			var sFixedUrl1 = this.oCentralModel.sServiceUrl + "/AttachmentSet(SystemAlias='";
			var sFixedUrl2 = "',TaskId='";
			var sFixedUrl3 = "',InstanceID='";
			var sFixedUrl4 = "',IsOutBox=" + this.oConfig.viewMode.outbox + ",ID='" + sAttachmentType + "')/$value";
			var sDocumentUrl = document.URL;
			var aLookupParts = sDocumentUrl.split(/[\s//]+/);
			if (aLookupParts.length > 2 && aLookupParts[1]) {
				sFullUrl = "https://" + aLookupParts[1] + sFixedUrl1 + this.oConfig.SystemAlias + sFixedUrl2 + this.oConfig.TaskType +
					sFixedUrl3 +
					this.oConfig.WI_ID + sFixedUrl4;
			}
			return sFullUrl;
		},
		/* Message Strip: Handle Message Strip business logic for bTravel */
		fnGenerateBtravelMessageStrip: function () {
			var oDetail = this.getModel("detail").getData();
			return {
				bMessageFlag: true,
				sMessageType: oDetail.WorklistSupports.MessageType ? oDetail.WorklistSupports.MessageType : "None",
				sMessageText: oDetail.WorklistSupports.MessageText,
				bContactUs: false
			};
		},
		/* Message Strip: Handle Message Strip business logic for WorkON */
		fnGenerateWorkOnMessageStrip: function () {
			var oSettings = this.getModel("settings").getData();
			var oAdditionalDetail = this.getModel("additionalDetail").getData();
			var oBundle = this.getResourceBundle();
			var sApproveLabel = oBundle.getText("custom.central.approved");
			var sRejectLabel = oBundle.getText("custom.central.rejected");
			var sAction = "";
			var oResult = {
				bMessageFlag: false,
				sMessageType: "Warning",
				sMessageText: "",
				bContactUs: false
			};
			switch (oSettings.sourceOnly.flag) {
			case "1":
				oResult.bMessageFlag = true;
				sAction = sApproveLabel;
				oResult.sMessageText = Device.system.phone ? oBundle.getText("custom.message.phone", ["", oAdditionalDetail.SystemName]) :
					oBundle.getText(
						"custom.message.ApproveAndRejectNullable", [sAction, oAdditionalDetail.SystemName]);
				break;
			case "2":
				oResult.bMessageFlag = true;
				sAction = sRejectLabel;
				oResult.sMessageText = Device.system.phone ? oBundle.getText("custom.message.phone", ["", oAdditionalDetail.SystemName]) :
					oBundle.getText(
						"custom.message.ApproveAndRejectNullable", [sAction, oAdditionalDetail.SystemName]);
				break;
			case "3":
				oResult.bMessageFlag = true;
				sAction = sApproveLabel + "/" + sRejectLabel;
				oResult.sMessageText = Device.system.phone ? oBundle.getText("custom.message.phone", ["", oAdditionalDetail.SystemName]) :
					oBundle.getText(
						"custom.message.ApproveAndRejectNullable", [sAction, oAdditionalDetail.SystemName]);
				break;
			case "4":
				oResult.bMessageFlag = true;
				oResult.sMessageText = Device.system.phone ? oBundle.getText("custom.message.phone", ["", oAdditionalDetail.SystemName]) :
					oBundle.getText(
						"custom.message.MoreSourceOnlyButtons", [oAdditionalDetail.SystemName]);
				break;
			}
			return oResult;
		},
		/* Message Strip: Handle Message Strip business logic for ITSP */
		fnGenerateItspMessageStrip: function () {
			var oBundle = this.getResourceBundle();
			var oResult = {
				bMessageFlag: !this.oConfig.viewMode.outbox,
				sMessageType: "Information",
				sMessageText: oBundle.getText("custom.message.itspDataSyncUp"),
				bContactUs: true
			};
			return oResult;
		},
		/* Message Strip: Handle Message Strip business logic for IPT */
		fnGenerateIptMessageStrip: function () {
			var oDetail = this.getModel("detail").getData();
			return {
				bMessageFlag: oDetail.WorklistSupports.MessageFlag && !this.bIsIOS,
				sMessageType: oDetail.WorklistSupports.MessageType ? oDetail.WorklistSupports.MessageType : "None",
				sMessageText: oDetail.WorklistSupports.MessageText,
				bContactUs: false
			};
		},
		/* Message Strip: Handle Message Strip business logic for Non-SAP */
		fnGenerateNonSapMessageStrip: function () {
			var oSettings = this.getModel("settings").getData();
			var oDetail = this.getModel("detail").getData();
			var oAdditionalDetail = this.getModel("additionalDetail").getData();
			var oBundle = this.getResourceBundle();
			var sApproveLabel = oBundle.getText("custom.central.approved");
			var sRejectLabel = oBundle.getText("custom.central.rejected");
			var sAction = "";
			var oResult = {
				bMessageFlag: oDetail.WorklistSupports.MessageFlag,
				sMessageType: oDetail.WorklistSupports.MessageType ? oDetail.WorklistSupports.MessageType : "None",
				sMessageText: oDetail.WorklistSupports.MessageText,
				bContactUs: false
			};
			if (this.oConfig.viewMode.hideMessageStrip || this.oConfig.viewMode.outbox) {
				oResult.bMessageFlag = false;
			} else if (!oSettings.approve.visible && oSettings.reject.visible) {
				sAction = sApproveLabel;
				oResult.bMessageFlag = true;
				oResult.sMessageType = "Warning";
				oResult.sMessageText = Device.system.phone ? oBundle.getText("custom.message.phone", ["", oAdditionalDetail.SystemName]) :
					oBundle.getText("custom.message.ApproveAndRejectNullable", [sAction, oAdditionalDetail.SystemName]);
			} else if (oSettings.approve.visible && !oSettings.reject.visible) {
				sAction = sRejectLabel;
				oResult.bMessageFlag = true;
				oResult.sMessageType = "Warning";
				oResult.sMessageText = Device.system.phone ? oBundle.getText("custom.message.phone", ["", oAdditionalDetail.SystemName]) :
					oBundle.getText("custom.message.ApproveAndRejectNullable", [sAction, oAdditionalDetail.SystemName]);
			} else if (!oSettings.approve.visible && !oSettings.reject.visible) {
				sAction = sApproveLabel + "/" + sRejectLabel;
				oResult.bMessageFlag = true;
				oResult.sMessageType = "Warning";
				oResult.sMessageText = Device.system.phone ? oBundle.getText("custom.message.phone", ["", oAdditionalDetail.SystemName]) :
					oBundle.getText("custom.message.ApproveAndRejectNullable", [sAction, oAdditionalDetail.SystemName]);
			}
			return oResult;
		},
		/* Message Strip: Handle Message Strip business logic for SAP */
		fnGenerateSapMessageStrip: function () {
			var oDetail = this.getModel("detail").getData();
			return {
				bMessageFlag: oDetail.WorklistSupports.MessageFlag,
				sMessageType: oDetail.WorklistSupports.MessageType ? oDetail.WorklistSupports.MessageType : "None",
				sMessageText: oDetail.WorklistSupports.MessageText,
				bContactUs: false
			};
		},
		/* Message Strip: Handle Message Strip on Object Header */
		fnUpdateMessageStrip: function () {
			var oDetail = this.getModel("detail").getData();
			var oMessageStripSettings;
			var oContainer = this.byId("messageStripContainer");
			var oMessageStrip = this.byId("messageStrip");
			var oMessageStripContactUs = this.byId("messageStripContactUs");
			if (oDetail.WorklistSupports.IsNONSAP) {
				if (this.oConfig.SystemAlias === "TRAVEL_UIB_L") {
					oMessageStripSettings = this.fnGenerateBtravelMessageStrip();
				} else if (this.oConfig.SystemAlias === "WORKON_UIB_L") {
					oMessageStripSettings = this.fnGenerateWorkOnMessageStrip();
				} else if (this.oConfig.SystemAlias === "ITSP_UIB_L") {
					oMessageStripSettings = this.fnGenerateItspMessageStrip();
				} else if (this.oConfig.viewMode.iptSystem) {
					oMessageStripSettings = this.fnGenerateIptMessageStrip();
				} else if (this.oConfig.SystemAlias === "PISA_UIB_L") {
					oMessageStripSettings = this.fnGenerateSapMessageStrip();
				} else {
					oMessageStripSettings = this.fnGenerateNonSapMessageStrip();
				}
			} else {
				oMessageStripSettings = this.fnGenerateSapMessageStrip();
			}
			oMessageStrip.setType(oMessageStripSettings.sMessageType);
			oMessageStrip.setText(oMessageStripSettings.sMessageText);
			oMessageStripContactUs.setVisible(oMessageStripSettings.bContactUs && !this.bIsIOS);
			oContainer.setVisible(oMessageStripSettings.bMessageFlag);
		},
		/* Message Strip: Handle Contact Us link on Message Strip */
		fnHandleContactUsPress: function () {
			var sTo = "itservicedesk@bosch.com";
			var sSubject = "UIB 3.0 Support Request";
			var sBody = "";
			sBody += "Hello IT Service Desk,\n\n";
			sBody += "1. Explanation / Summary:\n\n\n";
			sBody += "2. Attachments:\n\n\n";
			sBody += "3. Expectation / Request:\n\n\n";
			sBody += "4. User IDs (related to the request):\n\n\n";
			sBody += "Thank you,";
			sap.m.URLHelper.triggerEmail(sTo, sSubject, sBody);
		},
		/* Utils for Custom Footer */
		fnGetCurrentDecisionButton: function (sModelKey, sCriteria) {
			var oDecisionButtons = this.getModel(sModelKey).getData();
			return oDecisionButtons.filter(function (o) {
				return o.Nature === sCriteria || o.DecisionKey === sCriteria;
			})[0];
		},
		_findListItemById: function (sViewId, sId) {
			var aListItems = this.byId(sViewId).getItems();
			var oResult;
			for (var i = 0; i < aListItems.length; i++) {
				if (aListItems[i].getId() === sId) {
					oResult = aListItems[i];
				}
			}
			return oResult;
		},
		searchUsers: function (sOrigin, sSearchPattern, iMaxResults, fnSuccess) {
			this.oGoogleAnalytics.startTracking("Search Users");
			var that = this;
			var oParams = {
				SAP__Origin: "'" + sOrigin + "'",
				SearchPattern: "'" + sSearchPattern + "'",
				MaxResults: iMaxResults
			};
			this.oDataRead(this.oTaskProcessingModel, "/SearchUsers",
				oParams,
				function (oData) {
					if (oData && oData.results) {
						if (fnSuccess) {
							fnSuccess(oData.results);
						}
						that.oGoogleAnalytics.endTracking("Search Users");
					}
				},
				function (oError) {
					that.oDataRequestFailed(that.oTaskProcessingModel, oError);
				}
			);
		},
		fnUpdateSingleTask: function () {
			/* eslint-disable sap-ui5-no-private-prop */
			var that = this;
			var oApplication = sap.ca.scfld.md.app.Application.getImpl();
			var oDataManager = oApplication.oMHFHelper.oDataManager;
			var oMasterCtrl = oApplication.oCurController.MasterCtrl;
			var sContextPath = "/TaskCollection(SAP__Origin='" + this.oConfig.SystemAlias + "',InstanceID='" + this.oConfig.WI_ID + "')";
			var fnRefreshTask = function () {
				oApplication.getComponent().getEventBus().publish("com.bosch.uib.rb0g.uib_central_ui", "refreshTask", {
					"contextPath": sContextPath
				});
			};
			var fnNavigateBack = function () {
				if (window.history.length > 0) {
					window.history.back();
				}
			};
			var fnBackHandler = function () {
				oMasterCtrl._setListBusyIndicator(false);
				if (Device.system.phone) {
					fnNavigateBack();
				}
			};
			oMasterCtrl._setListBusyIndicator(true);
			oDataManager.oDataRead("/TaskCollection(SAP__Origin='" + this.oConfig.SystemAlias + "',InstanceID='" + this.oConfig.WI_ID + "')",
				null,
				function (oData) {
					oDataManager.processListAfterAction(that.oConfig.SystemAlias, that.oConfig.WI_ID);
					oDataManager.fireActionPerformed();
					if (oData.InstanceID === "000000000000" || oData.Status === "NOT_VALID") {
						fnRefreshTask();
					}
					fnBackHandler();
				}
			);
		},
		fnRefreshMasterList: function () {
			if (!sap.ca.scfld) {
				return;
			}
			var oApplication = sap.ca.scfld.md.app.Application.getImpl();
			var oMasterCtrl = oApplication.oCurController.MasterCtrl;
			var fnNavigateBack = function () {
				if (window.history.length > 0) {
					window.history.back();
				}
			};
			var fnBackHandler = function () {
				if (Device.system.phone) {
					fnNavigateBack();
				}
			};
			if (this.oConfig.viewMode.expert) {
				var sContextPath = "/TaskCollection(SAP__Origin='" + this.oConfig.SystemAlias + "',InstanceID='" + this.oConfig.WI_ID + "')";
				oApplication.getComponent().getEventBus().publish("cross.fnd.fiori.inbox", "refreshTask", {
					"contextPath": sContextPath
				});
				fnNavigateBack();
			} else {
				if (this.oConfig.SystemAlias === "TRAVEL_UIB_L") {
					var oMHFHelper = oApplication.oMHFHelper;
					oMHFHelper.refreshList(oMasterCtrl, true);
					fnBackHandler();
				} else {
					this.fnUpdateSingleTask();
				}
			}
		},
		/* Handle Approve button on Custom Footer */
		onApproveBtnPressed: function () {
			var oDecision = this.getModel("settings").getData().approve;
			this.showDecisionDialog("Approve", oDecision, true);
		},
		/* Handle Reject button on Custom Footer */
		onRejectBtnPressed: function () {
			var oDecision = this.getModel("settings").getData().reject;
			this.showDecisionDialog("Reject", oDecision, true);
		},
		/* Handle Reply button on Custom Footer for APM */
		onReplyBtnPressed: function () {
			var oDecision = {
				decisionKey: "REPLY",
				decisionText: this.getResourceBundle().getText("custom.central.reply.button"),
				commentMandatory: true
			};
			this.showDecisionDialog("Reply", oDecision, true);
		},
		/* Handle Send Back button on Custom Footer for SWIFT */
		onSendBackBtnPressed: function () {
			var oDecision = this.getModel("settings").getData().sendBack;
			this.showDecisionDialog("SendBack", oDecision, true);
		},
		/* Show decision dialog */
		showDecisionDialog: function (sFunctionImportName, oDecision, bShowNote) {
			var sQuestion = this.getResourceBundle().getText("XMSG_DECISION_QUESTION", oDecision.decisionText);
			if (this.oConfig.decisionWarningMessages) {
				var aWarningMessages = this.oConfig.decisionWarningMessages;
				for (var i = 0; i < aWarningMessages.length; i++) {
					if (aWarningMessages[i][oDecision.nature]) {
						sQuestion += "\n" + this.getResourceBundle().getText(aWarningMessages[i][oDecision.nature]);
					}
				}
			}
			this.oConfirmationDialogManager.showDecisionDialog(this.getResourceBundle(), {
				question: sQuestion,
				textAreaLabel: this.getResourceBundle().getText("XFLD_TextArea_Decision"),
				showNote: bShowNote,
				title: this.getResourceBundle().getText("XTIT_SUBMIT_DECISION"),
				confirmButtonLabel: this.getResourceBundle().getText("XBUT_SUBMIT"),
				noteMandatory: oDecision.commentMandatory,
				confirmActionHandler: jQuery.proxy(function (oDecision, sNote) {
					this.sendAction(sFunctionImportName, oDecision, sNote);
				}, this, oDecision),
				maxLength: this.oConfig.decisionNoteLength,
				showExceededText: this.oConfig.exceededText
			});
		},
		/* Send decision action */
		sendAction: function (sFunctionImportName, oDecision, sNote) {
			this.oGoogleAnalytics.startTracking(sFunctionImportName);
			var oModel;
			var sPath;
			var oData = {
				SAP__Origin: "'" + this.oConfig.SystemAlias + "'",
				InstanceID: "'" + this.oConfig.WI_ID + "'",
				DecisionKey: "'" + oDecision.decisionKey + "'",
				Comments: "'" + sNote + "'"
			};
			var sMessage = this.getResourceBundle().getText("dialog.success.complete");
			switch (sFunctionImportName) {
			case "Approve":
			case "Reject":
				oModel = this.oTaskProcessingModel;
				sPath = "/Decision";
				break;
			case "MarkAsProcessed":
				oModel = this.oTaskProcessingModel;
				sPath = "/Decision";
				break;
			case "Reply":
			case "StopGR":
				oModel = this.oCentralModel;
				sPath = "/Decision";
				oData.SystemAlias = "'" + this.oConfig.SystemAlias + "'";
				oData.TaskId = "'" + this.oConfig.TaskType + "'";
				break;
			case "SendBack":
				oModel = this.oConfig.SystemAlias === "PILUM_UIB_L" ? this.oTaskProcessingModel : this.oCentralModel;
				sPath = "/Decision";
				oData.SystemAlias = "'" + this.oConfig.SystemAlias + "'";
				oData.TaskId = "'" + this.oConfig.TaskType + "'";
				break;
			}
			this.fnSetDetailViewState(true);
			this._performPost(oModel, sPath, oData, jQuery.proxy(function () {
				jQuery.sap.delayedCall(500, this, function () {
					MessageToast.show(sMessage);
				});
				this.fnDisplayActiveFeedbackDialog();
				this.fnRefreshMasterList();
				this.oGoogleAnalytics.endTracking(sFunctionImportName);
			}, this), jQuery.proxy(function () {
				this.fnSetDetailViewState(false);
				Log.error("Perform submitting decision failed!");
			}, this), this.getResourceBundle().getText("dialog.error.generic.action"));
		},
		/* Handle Forward button on Custom Footer */
		onForwardBtnPressed: function () {
			var oView = this.getView();
			var oDialog = this.byId("ForwardDialog");
			if (!oDialog) {
				Fragment.load({
					id: oView.getId(),
					name: "com.bosch.uib.rb0g.uib_central_ui.fragments.ForwardDialog",
					controller: this
				}).then(function (oFragment) {
					oView.addDependent(oFragment);
					oFragment.open();
				});
			} else {
				oDialog.open();
			}
		},
		onForwardDialogCancelled: function () {
			var oSettingsModel = this.getModel("settings");
			oSettingsModel.setProperty("/agents", []);
			this.byId("fd-searchfield").setValue("");
			this.byId("fd-agents").setNoDataText(this.getResourceBundle().getText("view.Forward.noRecipients"));
			this.byId("ForwardDialog").close();
		},
		onForwardDiaglogAgentSearch: function (oEvent) {
			var sSearchTerm = oEvent.getParameters().query;
			var oSettingsModel = this.getModel("settings");
			var oAgentsList = this.byId("fd-agents");
			if (sSearchTerm.length !== 0) {
				this._setBusyIndicatorOnDetailControls(oAgentsList, true);
				this.searchUsers(this.oConfig.SystemAlias, sSearchTerm, 100, jQuery.proxy(function (oResults) {
					this._setBusyIndicatorOnDetailControls(oAgentsList, false);
					oSettingsModel.setProperty("/agents", []);
					oSettingsModel.setProperty("/agents", oResults);
					oAgentsList.rerender();
				}, this));
			} else {
				oSettingsModel.setProperty("/agents", []);
				oAgentsList.rerender();
			}
			oAgentsList.setNoDataText(this.getResourceBundle().getText("view.Forward.noRecipientsAfterSearch"));
		},
		onForwardDialogSelectAgent: function (oEvent) {
			var oView = this.getView();
			var oDialog = oView.byId("ForwardConfirmationDialog");
			var oSettings = this.getModel("settings").getData();
			var oSettingsModel = this.getModel("settings");
			var oSelectedItem = this._findListItemById("fd-agents", oEvent.getParameters().id);
			var path = oSelectedItem.getBindingContextPath();
			var agentIndex = path.substring(8, path.length);
			var agent = oSettings.agents[agentIndex];
			if (agent) {
				oSettingsModel.setProperty("/currentSelectedUserId", agent.UniqueName);
				oSettingsModel.setProperty("/currentSelectedUserName", agent.DisplayName);
				oSettingsModel.setProperty("/agents", []);
				oView.byId("fd-searchfield").setValue("");
				oView.byId("fd-agents").setNoDataText(this.getResourceBundle().getText("view.Forward.noRecipients"));
				oView.byId("ForwardDialog").close();
			}
			if (!oDialog) {
				Fragment.load({
					id: oView.getId(),
					name: "com.bosch.uib.rb0g.uib_central_ui.fragments.ForwardConfirmationDialog",
					controller: this
				}).then(function (oFragment) {
					oView.addDependent(oFragment);
					oFragment.open();
				});
			} else {
				oDialog.open();
			}
		},
		onForwardDialogDetailPress: function (oEvent) {
			var oSelectedItem = this._findListItemById("fd-agents", oEvent.getParameters().id);
			var path = oSelectedItem.getBindingContextPath();
			var agentIndex = path.substring(8, path.length);
			var agent = this.getModel("settings").getData().agents[agentIndex];
			if (Device.system.tablet && Device.orientation.portrait) {
				EmployeeCard.displayEmployeeCard(this.getResourceBundle(), oEvent.getSource()._detailIcon, agent);
			} else {
				EmployeeCard.displayEmployeeCard(this.getResourceBundle(), oEvent.getSource(), agent);
			}
		},
		/* Handle Submit Forward for Forward button */
		onForwardConfirmationDialogSubmitted: function () {
			this.oGoogleAnalytics.startTracking("Forward");
			var oSettings = this.getModel("settings").getData();
			var sComments = this.byId("fcd-comments").getValue();
			var oData = {
				SAP__Origin: "'" + this.oConfig.SystemAlias + "'",
				InstanceID: "'" + this.oConfig.WI_ID + "'",
				ForwardTo: "'" + oSettings.currentSelectedUserId + "'",
				Comments: "'" + sComments + "'"
			};
			this.fnSetDetailViewState(true);
			this._performPost(this.oTaskProcessingModel, "/Forward", oData, jQuery.proxy(function () {
				jQuery.sap.delayedCall(500, this, function () {
					MessageToast.show(this.getResourceBundle().getText("dialog.success.forward", oSettings.currentSelectedUserName));
				});
				this.fnRefreshMasterList();
				this.oGoogleAnalytics.endTracking("Forward");
			}, this), jQuery.proxy(function () {
				this.fnSetDetailViewState(false);
				Log.error("Perform submitting forward failed!");
			}, this), this.getResourceBundle().getText("dialog.error.generic.action"));
			this.onForwardConfirmationDialogCancelled();
		},
		onForwardConfirmationDialogCancelled: function () {
			this.byId("fcd-comments").setValue("");
			this.byId("ForwardConfirmationDialog").close();
		},
		/* Handle Open Task button on Custom Footer */
		onOpenBtnPressed: function () {
			this.oGoogleAnalytics.startTracking("OpenTask");
			var that = this;
			var sApmOpenTaskUrl = this.fnGenerateCustomAttachmentUrl("APM_OPENTASK");
			this.oCentralModel.read("/LinkSet(SystemAlias='" + this.oConfig.SystemAlias + "',TaskId='" + this.oConfig.TaskType +
				"',InstanceID='" + this.oConfig.WI_ID + "')", {
					success: function (oResult) {
						var sUrl = oResult.OpenTaskUrl;
						if (sUrl && sUrl.length > 0) {
							sap.m.URLHelper.redirect(oResult.OpenTaskUrl, true);
						}
						if (that.oConfig.viewMode.apmSystem && (!sUrl || sUrl.length === 0)) {
							sap.m.URLHelper.redirect(sApmOpenTaskUrl, true);
						}
						that.oGoogleAnalytics.endTracking("OpenTask");
					},
					error: function (oError) {
						Log.error(oError);
					}
				});
		},
		/* Handle Request Information button on Custom Footer */
		onCustomForwardBtnPressed: function () {
			this.initRequestInformationDialog("FORWARD");
		},
		onRequestBtnPressed: function () {
			this.initRequestInformationDialog("REQUEST-INFORMATION");
		},
		onAddApproverAfterBtnPressed: function () {
			var oSettingsModel = this.getModel("settings");
			var sDecisionKey = oSettingsModel.getProperty("/addApproverAfter/decisionKey");
			this.initRequestInformationDialog(sDecisionKey);
		},
		onAddApproverBeforeBtnPressed: function () {
			var oSettingsModel = this.getModel("settings");
			var sDecisionKey = oSettingsModel.getProperty("/addApproverBefore/decisionKey");
			this.initRequestInformationDialog(sDecisionKey);
		},
		initRequestInformationDialog: function (sRequestMode) {
			var oView = this.getView();
			var oDialog = oView.byId("RequestInformationDialog");
			var oSettingsModel = this.getModel("settings");
			oSettingsModel.setProperty("/requestMode", sRequestMode);
			if (!oDialog) {
				Fragment.load({
					id: oView.getId(),
					name: "com.bosch.uib.rb0g.uib_central_ui.fragments.RequestInformationDialog",
					controller: this
				}).then(function (oFragment) {
					oView.addDependent(oFragment);
					oFragment.open();
				});
			} else {
				oDialog.open();
			}
		},
		onRequestInformationDialogCancelled: function () {
			var oSettingsModel = this.getModel("settings");
			oSettingsModel.setProperty("/agents", []);
			this.byId("rid-searchfield").setValue("");
			this.byId("rid-agents").setNoDataText(this.getResourceBundle().getText("view.Forward.noRecipients"));
			this.byId("RequestInformationDialog").close();
		},
		onRequestInformationDialogAgentSearch: function (oEvent) {
			var sSearchTerm = oEvent.getParameters().query;
			var oSettingsModel = this.getModel("settings");
			var oAgentsList = this.byId("rid-agents");
			if (sSearchTerm.length !== 0) {
				this._setBusyIndicatorOnDetailControls(oAgentsList, true);
				this.searchUsers(this.oConfig.SystemAlias, sSearchTerm, 100, jQuery.proxy(function (oResults) {
					this._setBusyIndicatorOnDetailControls(oAgentsList, false);
					oSettingsModel.setProperty("/agents", []);
					oSettingsModel.setProperty("/agents", oResults);
					oAgentsList.rerender();
				}, this));
			} else {
				oSettingsModel.setProperty("/agents", []);
				oAgentsList.rerender();
			}
			oAgentsList.setNoDataText(this.getResourceBundle().getText("view.Forward.noRecipientsAfterSearch"));
		},
		onRequestInformationDialogSelectAgent: function (oEvent) {
			var oView = this.getView();
			var oDialog = oView.byId("RequestInformationConfirmationDialog");
			var oSettingsModel = this.getModel("settings");
			var oSettings = this.getModel("settings").getData();
			var oSelectedItem = this._findListItemById("rid-agents", oEvent.getParameters().id);
			var path = oSelectedItem.getBindingContextPath();
			var agentIndex = path.substring(8, path.length);
			var agent = oSettings.agents[agentIndex];
			if (agent) {
				oSettingsModel.setProperty("/currentSelectedUserId", agent.UniqueName);
				oSettingsModel.setProperty("/currentSelectedUserName", agent.DisplayName);
				oSettingsModel.setProperty("/agents", []);
				oView.byId("rid-searchfield").setValue("");
				oView.byId("rid-agents").setNoDataText(this.getResourceBundle().getText("view.Forward.noRecipients"));
				oView.byId("RequestInformationDialog").close();
				var oCurrentDecision = this.fnGetCurrentDecisionButton("customDecisionButtons", oSettings.requestMode);
				oSettingsModel.setProperty("/requiredComments", oCurrentDecision.CommentMandatory);
			}
			if (!oDialog) {
				Fragment.load({
					id: oView.getId(),
					name: "com.bosch.uib.rb0g.uib_central_ui.fragments.RequestInformationConfirmationDialog",
					controller: this
				}).then(function (oFragment) {
					oView.addDependent(oFragment);
					oFragment.open();
				});
			} else {
				oDialog.open();
			}
		},
		onRequestInformationDialogDetailPress: function (oEvent) {
			var oSelectedItem = this._findListItemById("rid-agents", oEvent.getParameters().id);
			var path = oSelectedItem.getBindingContextPath();
			var agentIndex = path.substring(8, path.length);
			var agent = this.getModel("settings").getData().agents[agentIndex];
			if (Device.system.tablet && Device.orientation.portrait) {
				EmployeeCard.displayEmployeeCard(this.getResourceBundle(), oEvent.getSource()._detailIcon, agent);
			} else {
				EmployeeCard.displayEmployeeCard(this.getResourceBundle(), oEvent.getSource(), agent);
			}
		},
		/* Handle Submit Request for Request Information button */
		onRequestInformationConfirmationDialogCommentsLiveChanged: function () {
			var oSettings = this.getModel("settings").getData();
			var oComments = this.byId("ricd-comments");
			var oSubmitBtn = this.byId("ricd-submitBtn");
			if (oSettings.requiredComments) {
				if (oComments.getValue().length > 0) {
					oSubmitBtn.setEnabled(true);
				} else {
					oSubmitBtn.setEnabled(false);
				}
			}
		},
		onRequestInformationConfirmationDialogSubmitted: function () {
			this.oGoogleAnalytics.startTracking("Forward");
			var oSettings = this.getModel("settings").getData();
			var sComments = this.byId("ricd-comments").getValue();
			var oData = {
				SAP__Origin: "'" + this.oConfig.SystemAlias + "'",
				InstanceID: "'" + this.oConfig.WI_ID + "'",
				SystemAlias: "'" + this.oConfig.SystemAlias + "'",
				TaskId: "'" + this.oConfig.TaskType + "'",
				DecisionKey: "'" + oSettings.requestMode + "'",
				ForwardTo: "'" + oSettings.currentSelectedUserId + "'",
				Comments: "'" + sComments + "'"
			};
			this.fnSetDetailViewState(true);
			this._performPost(this.oCentralModel, "/Forward", oData, jQuery.proxy(function () {
				jQuery.sap.delayedCall(500, this, function () {
					MessageToast.show(this.getResourceBundle().getText("dialog.success.forward", oSettings.currentSelectedUserName));
				});
				this.fnRefreshMasterList();
				this.oGoogleAnalytics.endTracking("Forward");
			}, this), jQuery.proxy(function () {
				this.fnSetDetailViewState(false);
				Log.error("Perform submitting request information failed!");
			}, this), this.getResourceBundle().getText("dialog.error.generic.action"));
			this.onRequestInformationConfirmationDialogCancelled();
		},
		onRequestInformationConfirmationDialogCancelled: function () {
			var oSettings = this.getModel("settings").getData();
			var oSubmitBtn = this.byId("ricd-submitBtn");
			if (oSettings.requiredComments) {
				oSubmitBtn.setEnabled(false);
			}
			this.byId("ricd-comments").setValue("");
			this.byId("RequestInformationConfirmationDialog").close();
		},
		/* Mya Chatbot button on Custom Footer */
		onMyaChatbotBtnPressed: function (oEvent) {
			var sUrl = Configuration.fnIsProductionEnvironment() ? Configuration.MYA_CHATBOT_URL_PRODUCTION : Configuration.MYA_CHATBOT_URL_DEVELOPMENT;
			sap.m.URLHelper.redirect(sUrl, true);
		},
		/* Handle More button on Custom Footer */
		onMoreBtnPressed: function (oEvent) {
			var oButton = oEvent.getSource();
			var oView = this.getView();
			var oDialog = this.byId("MoreActionSheet");
			if (!oDialog) {
				Fragment.load({
					id: oView.getId(),
					name: "com.bosch.uib.rb0g.uib_central_ui.fragments.MoreActionSheet",
					controller: this
				}).then(function (oFragment) {
					oView.addDependent(oFragment);
					oFragment.openBy(oButton);
				});
			} else {
				oDialog.openBy(oButton);
			}
		},
		/* Handle Share button on Custom Footer */
		onActionBtnPressed: function (oEvent) {
			var oButton = oEvent.getSource();
			var oView = this.getView();
			var oDialog = this.byId("ShareActionSheet");
			if (!oDialog) {
				Fragment.load({
					id: oView.getId(),
					name: "com.bosch.uib.rb0g.uib_central_ui.fragments.ShareActionSheet",
					controller: this
				}).then(function (oFragment) {
					oView.addDependent(oFragment);
					oFragment.openBy(oButton);
				});
			} else {
				oDialog.openBy(oButton);
			}
		},
		onSendEmailPressed: function () {
			var oEmailHelper = new EmailHelper(this.getModel("additionalDetail").getData(), this.getResourceBundle());
			var sSubject = oEmailHelper.getMailSubject();
			var sBody = oEmailHelper.getMailBody();
			sap.m.URLHelper.triggerEmail("", sSubject, sBody);
		},
		/* Custom logic for Open Task button */
		fnEnableOpenTaskButton: function (oTask) {
			var bResult = oTask.OpenTaskSrv && oTask.OpenTaskSrv.length > 0;
			if (this.oConfig.viewMode.ppmGrSystem || this.oConfig.viewMode.crmcSystem) {
				bResult = false;
			}
			return bResult;
		},
		/* Handle Edit Accounting Table button on APM */
		fnHandleEditAccountingTable: function () {
			if (!this.oConfig.viewMode.apmSystem) {
				return;
			}
			var oSettings = this.getModel("settings").getData();
			if (!this.oConfig.viewMode.outbox && oSettings.editAccountingTableUrl.length > 0) {
				var oContainer = this.byId("editAccountingTableContainer");
				var oEditAccountingTableButton = this.byId("editAccountingTableButton");
				if (Device.system.phone) {
					oEditAccountingTableButton.attachPress(jQuery.proxy(this.fnDisplayEditAccountingTableWarning, this));
				} else {
					oEditAccountingTableButton.attachPress(jQuery.proxy(this.onEditAccountingTablePressed, this));
				}
				oContainer.setVisible(true);
			}
		},
		/* Handle Edit Accounting Table button on desktop */
		onEditAccountingTablePressed: function () {
			var iContentLoaded = 0;
			var oSettings = this.getModel("settings").getData();
			var that = this;
			var oDialog;
			var oCloseButton = new Icon({
				src: "sap-icon://decline",
				size: "1em",
				color: "#C0C0C0",
				hoverColor: "#787878",
				tooltip: that.getResourceBundle().getText("close.userdialog"),
				press: function () {
					that.fnRefreshMasterList();
					oDialog.close();
					oDialog.destroy();
				}
			});
			oCloseButton.addStyleClass("closeDialogButton");
			var oTitle = new Text({
				text: that.getResourceBundle().getText("custom.central.editAccountingTable.title")
			});
			var oHeader = new Bar({
				contentMiddle: oTitle,
				contentRight: oCloseButton
			});
			var oHTML = new HTML("idDialogContent", {
				content: "<iframe src=" + oSettings.editAccountingTableUrl + "></iframe>"
			});
			oDialog = new Dialog("idEditAccountingTableDialog", {
				showHeader: true,
				stretch: true,
				customHeader: oHeader,
				content: [oHTML]
			});
			oDialog.open();
			$("#idDialogContent").load(function () {
				if (iContentLoaded === 1) {
					that.fnRefreshMasterList();
					oDialog.close();
					oDialog.destroy();
				}
				iContentLoaded++;
			});
		},
		/* Display Edit Accounting Table warning dialog on mobile */
		fnDisplayEditAccountingTableWarning: function () {
			var that = this;
			var oDialog = new Dialog({
				title: that.getResourceBundle().getText("comments.tooltip"),
				type: "Message",
				content: new Text({
					text: that.getResourceBundle().getText("custom.central.editAccountingTable.warning")
				}),
				beginButton: new Button({
					text: that.getResourceBundle().getText("XBUT_CANCEL"),
					press: function () {
						oDialog.close();
					}
				}),
				afterClose: function () {
					oDialog.destroy();
				}
			});
			oDialog.open();
		},
		/* Handle state of decision buttons */
		fnHandleDecisionButtonsState: function (sMessageType) {
			if (sMessageType !== "Warning" && sMessageType !== "Error") {
				return;
			}
			var oSettingsModel = this.getModel("settings");
			if (this.oConfig.viewMode.apmSystem) {
				oSettingsModel.setProperty("/approve/enabled", false);
				oSettingsModel.setProperty("/reject/enabled", false);
			}
			if (sMessageType === "Error" && this.oConfig.viewMode.gmmcSystem) {
				oSettingsModel.setProperty("/approve/enabled", false);
				oSettingsModel.setProperty("/reject/enabled", false);
				oSettingsModel.setProperty("/forward/enabled", false);
			}
			if (sMessageType === "Error" && this.oConfig.SystemAlias === "PI0311_UIB_L_TRU") {
				oSettingsModel.setProperty("/approve/enabled", false);
			}
		},
		/* Handle state of Send Back button */
		fnHandleSendBackButtonState: function () {
			if (this.oConfig.SystemAlias !== "PI0311_UIB_L_TRU") {
				return;
			}
			var oSettingsModel = this.getModel("settings");
			if (this.oConfig.WI_ID.indexOf("CANCEL") !== -1) {
				oSettingsModel.setProperty("/sendBack/enabled", false);
			}
		},
		/* Handle visibility of Request Information button */
		fnGetRequestInformationButtonVisibility: function () {
			var bResult = true;
			var oDetail = this.getModel("detail").getData();
			if (this.oConfig.viewMode.apmSystem && (oDetail.WorklistSupports.MessageType === "Error" || this.oConfig.viewMode.hideRequestInformationButton)) {
				bResult = false;
			}
			return bResult;
		},
		/* Mark As Processed Button: Display Mark As Processed dialog */
		onMarkAsProcessedPressed: function () {
			var that = this;
			var oBundle = this.getView().getModel("i18n").getResourceBundle();
			var oDialog = new Dialog({
				title: oBundle.getText("markAsProcessed.dialog.title"),
				type: "Message",
				content: new Text({
					text: oBundle.getText("markAsProcessed.dialog.message")
				}),
				buttons: [
					new Button({
						text: oBundle.getText("XBUT_OK"),
						press: function () {
							that.onMarkAsProcessedDialogSubmitted();
							oDialog.close();
						}
					}),
					new Button({
						text: oBundle.getText("XBUT_CANCEL"),
						press: function () {
							oDialog.close();
						}
					})
				],
				afterClose: function () {
					oDialog.destroy();
				}
			});
			oDialog.open();
		},
		/* Mark As Processed Button: Handle Mark As Processed dialog confirmation */
		onMarkAsProcessedDialogSubmitted: function () {
			var oDecision = {
				decisionKey: "MARK_AS_PROCESSED"
			};
			this.sendAction("MarkAsProcessed", oDecision, "");
		},
		/* Custom translation for More details in PDF */
		fnGetCustomTranslationPdf: function (sKey) {
			var sResult;
			if (this.oConfig.SystemAlias !== "PD4011_UIB_L_TRU") {
				sResult = this.getResourceBundle().getText(sKey);
			} else {
				switch (sKey) {
				case "custom.info.moredetailinpdf":
					sResult = "More details in PDF";
					break;
				case "custom.info.clickhere":
					sResult = "Click here";
					break;
				default:
					sResult = "";
				}
			}
			return sResult;
		},
		/* Handle busy state on custom decision buttons source system */
		fnSetDetailViewState: function (bStatus) {
			var aDisabledButtons, sButton;
			var aSupportedButtons = [
				"approve",
				"reject",
				"viewSc",
				"stopGr",
				"send",
				"reply",
				"sendBack",
				"addApproverAfter",
				"addApproverBefore",
				"markAsProcessed",
				"forward",
				"customForward",
				"request",
				"open",
				"myaChatbot",
				"more",
				"share"
			];
			var oSettingsModel = this.getModel("settings");
			var oSettings = oSettingsModel.getData();
			if (bStatus) {
				aDisabledButtons = [];
				for (var i = 0; i < aSupportedButtons.length; i++) {
					sButton = aSupportedButtons[i];
					if (oSettings.hasOwnProperty(sButton)) {
						if (oSettings[sButton].enabled === undefined || oSettings[sButton].enabled) {
							oSettingsModel.setProperty("/" + sButton + "/enabled", !bStatus);
						} else {
							aDisabledButtons.push(sButton);
						}
					}
				}
				var oDisabledButtonsModel = new JSONModel(aDisabledButtons);
				this.setModel(oDisabledButtonsModel, "disabledButtons");
			} else {
				aDisabledButtons = this.getModel("disabledButtons").getData();
				for (var j = 0; j < aSupportedButtons.length; j++) {
					sButton = aSupportedButtons[j];
					if (oSettings.hasOwnProperty(sButton) && aDisabledButtons.indexOf(sButton) === -1) {
						oSettingsModel.setProperty("/" + sButton + "/enabled", !bStatus);
					}
				}
			}
			this.getView().setBusy(bStatus);
		},
		/* Handle PDF Viewer */
		fnHandlePdfViewer: function (sAttachmentType) {
			var sFileUrl = this.fnGenerateCustomAttachmentUrl(sAttachmentType) + "/";
			var oPdfViewer = new PDFViewer({
				source: this.encodeURL(sFileUrl),
				height: "600px"
			});
			this.byId("informationContainer").addItem(oPdfViewer);
		},
		/* Clear custom fragments when exiting */
		fnClearCustomFragments: function () {
			/* eslint-disable sap-no-dom-insertion */
			this.byId("object").destroyContent();
			this.byId("object").rerender();
			var sContainerId = this.byId("object").getId() + "-cont";
			$("#" + sContainerId).append(
				"<div class='sapUiLocalBusyIndicatorAnimation sapUiLocalBusyIndicatorAnimStandard'><div></div><div></div><div></div></div>"
			);
		},
		/* View SC Button for PPM GR */
		onViewScBtnPressed: function () {
			this.oGoogleAnalytics.startTracking("ViewSC");
			var oSettings = this.getModel("settings").getData();
			var sUrl = oSettings.viewShoppingCartUrl;
			if (sUrl && sUrl.length > 0) {
				sap.m.URLHelper.redirect(sUrl, true);
				this.oGoogleAnalytics.endTracking("ViewSC");
			}
		},
		/* Stop GR Button for PPM GR */
		onStopGrBtnPressed: function () {
			var oDecision = {
				decisionKey: "0001"
			};
			this.sendAction("StopGR", oDecision, "");
		},
		/* Display Active Feedback Dialog */
		fnDisplayActiveFeedbackDialog: function () {
			if (!sap.ca.scfld) {
				return;
			}
			var oApplication = sap.ca.scfld.md.app.Application.getImpl();
			var oMasterCtrl = oApplication.oCurController.MasterCtrl;
			var fnDisplayActiveFeedbackDialog = oMasterCtrl && oMasterCtrl.fnDisplayActiveFeedbackDialog;
			if (fnDisplayActiveFeedbackDialog && typeof fnDisplayActiveFeedbackDialog === 'function' && !Device.system.phone && !oMasterCtrl.bIncognito &&
				!oMasterCtrl.oDataManager.tableView) {
				fnDisplayActiveFeedbackDialog();
			}
		},
		/* MSAL Sign In */
		fnHideMainFooter: function () {
			var aFooterElements = $(".sapMPageFooter").control();
			if (aFooterElements.length === 0) {
				return;
			}
			for (var i = 0; i < aFooterElements.length; i++) {
				var oFooterElement = aFooterElements[i];
				var sFooterElementId = oFooterElement.getId();
				if (sFooterElementId.indexOf("mainPage") !== -1) {
					var oFooter = oFooterElement.getFooter();
					var sId = oFooter.getId();
					$("#" + sId).css("display", "none");
					return;
				}
			}
		},
		fnClearHideMainFooter: function () {
			var aFooterElements = $(".sapMPageFooter").control();
			if (aFooterElements.length === 0) {
				return;
			}
			for (var i = 0; i < aFooterElements.length; i++) {
				var oFooterElement = aFooterElements[i];
				var sFooterElementId = oFooterElement.getId();
				if (sFooterElementId.indexOf("mainPage") !== -1) {
					var oFooter = oFooterElement.getFooter();
					var sId = oFooter.getId();
					$("#" + sId).css("display", "");
					return;
				}
			}
		},
		fnHideObjectPageContent: function () {
			var oPage = this.byId("object");
			oPage.getContent().forEach(function (oContent) {
				oContent.setVisible(false);
			});
			this.byId("msalSignIn").setVisible(true);
			this.fnHideMainFooter();
		},
		fnShowObjectPageContent: function () {
			var oPage = this.byId("object");
			oPage.getContent().forEach(function (oContent) {
				if (oContent.getId().indexOf("messageStripContainer") == -1) {
					oContent.setVisible(true);
				}
			});
			this.byId("msalSignIn").setVisible(false);
			this.fnClearHideMainFooter();
		},
		fnInitializeMsalSignIn: function () {
			if (this.oConfig.SystemAlias !== "PP_UIB_L" || sessionStorage.getItem("uib.msal.account")) {
				return;
			}
			this.fnHideObjectPageContent();
			this.byId("msalSignIn").setVisible(true);
		},
		onMsalSignInPress: function (oEvent) {
			var oMessage = {
				type: "UIB",
				message: "msalSignIn"
			};
			window.postMessage(oMessage, "*");
			this.fnShowObjectPageContent();
		},
		showLocalErrorMessage: function (oError, fnError) {
			MessageBox.error(oError.message, {
				onClose: fnError,
				details: oError.responseText
			});
		},
		oDataRequestFailed: function (oModel, oError, fnError) {
			var sMessage, sDetails;
			if (oError.hasOwnProperty("customMessage")) {
				sMessage = oError.customMessage.message;
				sDetails = oError.customMessage.details;
			} else {
				if (oError.response && oError.response.statusCode === "0") {
					sMessage = this.getResourceBundle().getText("DataManager.connectionError");
				} else {
					sMessage = this.getResourceBundle().getText("DataManager.HTTPRequestFailed");
				}
				if (oError.response && oError.response.body !== "" && oError.response.statusCode === "400") {
					var oParsedError = JSON.parse(oError.response.body);
					sDetails = oParsedError.error.message.value;
				} else {
					sDetails = oError.response ? oError.response.body : null;
				}
			}
			var oParameters = {
				message: sMessage,
				responseText: sDetails
			};
			this.showLocalErrorMessage(oParameters, fnError);
			oModel.fireRequestFailed(oParameters);
		},
		getErrorMessage: function (oError) {
			var oMessage;
			if (oError.response && oError.response.body && oError.response.body !== "") {
				try {
					oMessage = JSON.parse(oError.response.body);
					return (oMessage.error.message.value ? oMessage.error.message.value : null);
				} catch (e) {
					return oError.response.body;
				}
			} else if (oError.responseText && oError.responseText !== "") {
				try {
					oMessage = JSON.parse(oError.responseText);
					return (oMessage.error.message.value ? oMessage.error.message.value : null);
				} catch (e) {
					return oError.responseText;
				}
			} else if (oError.getParameter("responseText") || oError.getParameter("response").body) {
				return oError.getParameter("responseText") ? oError.getParameter("responseText") : oError.getParameter("response").body;
			} else {
				return null;
			}
		},
		_performPost: function (oModel, sPath, oUrlParams, fnSuccess, fnError, sErrorMsg) {
			var sDetails, oCustomError;
			this.oDataCreate(
				oModel,
				sPath,
				oUrlParams,
				undefined,
				undefined,
				jQuery.proxy(function (oData, oResponse) {
					if (fnSuccess) {
						jQuery.proxy(fnSuccess(oData, oResponse), this);
					}
				}, this),
				jQuery.proxy(function (oError) {
					if (sErrorMsg) {
						sDetails = this.getErrorMessage(oError);
						oCustomError = {
							customMessage: {
								message: sErrorMsg,
								details: sDetails
							}
						};
					} else {
						sDetails = this.getErrorMessage(oError);
						oCustomError = {
							customMessage: {
								message: oError.message,
								details: sDetails
							}
						};
					}
					this.oDataRequestFailed(oModel, oCustomError, fnError);
				}, this)
			);
		},
		oDataRead: function (oModel, sPath, oUrlParams, fnSuccess, fnError, groupId) {
			var oSettings = {
				urlParameters: oUrlParams,
				success: fnSuccess,
				error: fnError,
				groupId: groupId
			};
			oModel.read(sPath, oSettings);
		},
		oDataCreate: function (oModel, sPath, oUrlParams, oData, oContext, fnSuccess, fnError) {
			var oSettings = {
				context: oContext,
				success: fnSuccess,
				error: fnError,
				urlParameters: oUrlParams
			};
			oModel.create(sPath, oData, oSettings);
		},
		oDataRemove: function (oModel, sPath, fnSuccess, fnError) {
			var oSettings = {
				success: fnSuccess,
				error: fnError
			};
			oModel.remove(sPath, oSettings);
		},
		oDataBatch: function (mParameters, oModel) {
			if (oModel.hasPendingChanges()) {
				oModel.resetChanges();
			}
			oModel.setDeferredBatchGroups([mParameters.sBatchGroupId]);
			var sPath;
			var oEntry = {
				batchGroupId: mParameters.sBatchGroupId
			};
			for (var i = 0; i < mParameters.numberOfRequests; i++) {
				if (mParameters.aUrlParameters) {
					oEntry.urlParameters = mParameters.aUrlParameters[i];
				}
				if (mParameters.aProperties) {
					oEntry.properties = mParameters.aProperties[i];
				}
				if (mParameters.sPath) {
					sPath = mParameters.sPath;
				} else if (mParameters.aPaths) {
					sPath = mParameters.aPaths[i];
				}
				if (!jQuery.sap.startsWith(sPath, "/")) {
					sPath = "/" + sPath;
				}
				if (mParameters.sMethod === "GET") {
					oModel.read(sPath, oEntry);
				}
			}
			oModel.submitChanges({
				batchGroupId: mParameters.sBatchGroupId,
				success: mParameters.fnSuccessCallback,
				error: mParameters.fnErrorCallback
			});
		},
		onExit: function () {
			if (this.oConfig.noStartupParameters) {
				return;
			}
			this.fnClearHideFooter();
			this.fnClearCustomFragments();
			this.fnDetachErrorTracking();
			this.oGoogleAnalytics.destroy();
		}

	});

});