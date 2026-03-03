sap.ui.define([
	"sap/ui/base/Object",
	"sap/m/Button",
	"sap/m/Dialog",
	"sap/m/Text",
	"sap/m/TextArea",
	"sap/m/Label"
], function (Object, Button, Dialog, Text, TextArea, Label) {
	"use strict";

	return {
		showDecisionDialog: function (oI18nBundle, oDialogSettings) {
			this.oI18nBundle = oI18nBundle;
			oDialogSettings = this._initializeDialogSettings(oDialogSettings);
			var oDialog = this._createConfirmationDialog(oDialogSettings.noteMandatory, oDialogSettings.question, oDialogSettings.title,
				oDialogSettings.confirmButtonLabel, oDialogSettings.showNote, oDialogSettings.textAreaLabel, oDialogSettings.maxLength,
				oDialogSettings.showExceededText);
			oDialog.getBeginButton().attachPress(jQuery.proxy(function (oEvent) {
				var sNote;
				if (oDialogSettings.showNote) {
					sNote = sap.ui.getCore().byId("confirmDialogTextarea").getValue();
				}
				if (!sNote) {
					sNote = "";
				}
				oEvent.getSource().setBusyIndicatorDelay(0);
				oDialogSettings.confirmActionHandler(sNote);
				oEvent.getSource().setBusy(true);
				oEvent.getSource().getParent().close();
			}, this));
			sap.ui.getCore().byId("confirmDialogTextarea").attachBrowserEvent("focusin", function (oEvent) {
				oEvent.target.maxLength = oDialogSettings.maxLength;
			});
			oDialog.open();
		},
		_initializeDialogSettings: function (oDialogSettings) {
			return jQuery.extend({
				noteMandatory: false,
				question: "",
				title: "",
				confirmButtonLabel: "",
				showNote: false,
				confirmActionHandler: function () {
					return;
				}
			}, oDialogSettings);
		},
		_createConfirmationDialog: function (bNoteMandatory, sQuestion, sTitle, sButtonLabel, bShowNote, sTextAreaLabel, iMaxLength,
			bShowExceededText) {
			var aContent;
			if (bShowNote) {
				aContent = [
					new Text("confirmDialogText", {
						text: sQuestion
					}),
					new sap.m.FlexBox({
						items: [
							new Label("label_confirmDialogTextarea", {
								labelFor: "confirmDialogTextarea",
								text: sTextAreaLabel,
								required: bNoteMandatory
							}),
							new TextArea("confirmDialogTextarea", {
								liveChange: function (oEvent) {
									var sText = oEvent.getParameter("value");
									var oDialogControl = oEvent.getSource().getParent().getParent();
									if (bNoteMandatory) {
										oDialogControl.getBeginButton().setEnabled(sText.trim().length > 0);
									}
								},
								maxLength: iMaxLength,
								showExceededText: bShowExceededText,
								width: "100%",
								placeholder: this.oI18nBundle.getText(bNoteMandatory ? "XMSG_COMMENT_MANDATORY" : "XMSG_COMMENT_OPTIONAL")
							})
						],
						direction: "Column"
					})
				];
			} else {
				aContent = [
					new Text("confirmDialogText", {
						text: sQuestion
					})
				];
			}
			var oDialog = new Dialog({
				title: sTitle,
				type: "Message",
				content: aContent,
				beginButton: new Button({
					text: sButtonLabel,
					tooltip: this.oI18nBundle.getText("submit.request"),
					enabled: !bNoteMandatory
				}),
				endButton: new Button({
					text: this.oI18nBundle.getText("XBUT_CANCEL"),
					tooltip: this.oI18nBundle.getText("cancel.request"),
					press: function (oEvent) {
						oDialog.close();
					}
				}),
				afterClose: function (oEvent) {
					oEvent.getSource().destroyContent();
				}
			});
			oDialog.addAriaDescribedBy("confirmDialogText");
			return oDialog;
		}
	};
}, true);