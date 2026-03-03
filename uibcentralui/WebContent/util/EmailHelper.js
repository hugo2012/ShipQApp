sap.ui.define([
	"sap/ui/base/Object",
	"sap/ui/core/format/DateFormat"
], function (Object, DateFormat) {
	"use strict";

	return Object.extend("com.bosch.uib.rb0g.uib_central_ui.util.EmailHelper", {

		constructor: function (oAdditionalDetail, oResourceBundle) {
			this.oAdditionalDetail = oAdditionalDetail;
			this.oResourceBundle = oResourceBundle;
		},

		_getTrimmedString: function (sText) {
			return sText.replace(/\s+/g, " ").trim();
		},

		_getDescriptionForShare: function (oData, sDescriptionText) {
			var sBody = "\n\n" + this.oResourceBundle.getText("share.email.body.detailsOfTheItem") + "\n\n";
			var oDateFormatter = DateFormat.getDateInstance();
			if (oData.TaskTitle && oData.TaskTitle.trim() !== "") {
				sBody += this.oResourceBundle.getText("item.taskTitle", oData.TaskTitle.trim()) + "\n";
			}
			if (oData.Priority && oData.Priority !== "") {
				sBody += this.oResourceBundle.getText("item.priority", this._formatterPriority(oData.SAP__Origin, oData.Priority)) + "\n";
			}
			if (oData.CompletionDeadLine) {
				sBody += this.oResourceBundle.getText("item.dueDate", oDateFormatter.format(oData.CompletionDeadLine, true)) + "\n";
			}
			if (sDescriptionText && sDescriptionText.trim() !== "") {
				sBody += this.oResourceBundle.getText("item.description", sDescriptionText) + "\n";
			} else if ((oData.Description) && (oData.Description.Description) && (oData.Description.Description.trim() !== "")) {
				sBody += this.oResourceBundle.getText("item.description", this._getTrimmedString(oData.Description.Description)) + "\n";
			}
			var sCreator = oData.CreatedByName;
			if (!sCreator || sCreator.trim() === "") {
				sCreator = oData.CreatedBy;
			}
			if (sCreator && sCreator.trim() !== "") {
				sBody += this.oResourceBundle.getText("item.createdBy", sCreator) + "\n";
			}
			if (oData.CreatedOn) {
				sBody += this.oResourceBundle.getText("item.createdOn", oDateFormatter.format(oData.CreatedOn, true)) + "\n";
			}
			return sBody;
		},

		_getDescriptionForShareInMail: function (oData, sDescriptionText) {
			var sBody = this._getDescriptionForShare(oData, sDescriptionText);
			sBody += this.oResourceBundle.getText("share.email.body.link", window.location.href.split("(").join("%28").split(")").join("%29")) +
				"\n";
			return sBody;
		},

		_formatterMailSubject: function (sPriority, sCreatedBy, sTaskTitle) {
			if (!sPriority && !sCreatedBy) {
				return this.oResourceBundle.getText("share.email.subject_no_priority_no_user", [sTaskTitle]);
			}
			if (!sPriority) {
				return this.oResourceBundle.getText("share.email.subject_no_priority", [sCreatedBy, sTaskTitle]);
			}
			if (!sCreatedBy) {
				return this.oResourceBundle.getText("share.email.subject_no_user", [sPriority, sTaskTitle]);
			}
			return this.oResourceBundle.getText("share.email.subject", [sPriority, sCreatedBy, sTaskTitle]);
		},

		_formatterPriority: function (sSystemAlias, sPriority) {
			if (!sSystemAlias || !sPriority) {
				return null;
			}
			switch (sPriority) {
			case "VERY_HIGH":
				return this.oResourceBundle.getText("view.Workflow.priorityVeryHigh");
			case "HIGH":
				return this.oResourceBundle.getText("view.Workflow.priorityHigh");
			case "MEDIUM":
				return this.oResourceBundle.getText("view.Workflow.priorityMedium");
			case "LOW":
				return this.oResourceBundle.getText("view.Workflow.priorityLow");
			}
			return sPriority;
		},

		getMailSubject: function () {
			var oData = this.oAdditionalDetail;
			var sPriority = this._formatterPriority(oData.SAP__Origin, oData.Priority);
			var sCreatedBy = oData.CreatedByName;
			var sTaskTitle = oData.TaskTitle;
			return this._formatterMailSubject(sPriority, sCreatedBy, sTaskTitle);
		},

		getMailBody: function () {
			var oData = this.oAdditionalDetail;
			if (jQuery.browser.msie) {
				return window.location.href.split("(").join("%28").split(")").join("%29");
			}
			var sFullMailBody = this._getDescriptionForShareInMail(oData);
			var sMailSubject = this.getMailSubject(oData);
			var sFullMailUrl = sap.m.URLHelper.normalizeEmail(null, sMailSubject, sFullMailBody);
			if (sFullMailUrl.length > 2000) {
				var sMinimalMailBody = this._getDescriptionForShareInMail(oData, " ");
				var sMinimalMailUrl = sap.m.URLHelper.normalizeEmail(null, sMailSubject, sMinimalMailBody);
				var iMaxDescriptionLength = 2000 - sMinimalMailUrl.length;
				var sDescription = "";
				if (oData.Description && oData.Description.Description) {
					sDescription = window.encodeURIComponent(this._getTrimmedString(oData.Description.Description));
				}
				sDescription = sDescription.substring(0, iMaxDescriptionLength);
				var bDecodeSucceeded = false;
				while (!bDecodeSucceeded || sDescription.length === 0) {
					bDecodeSucceeded = true;
					try {
						sDescription = window.decodeURIComponent(sDescription);
					} catch (oError) {
						sDescription = sDescription.substring(0, sDescription.length - 1);
						bDecodeSucceeded = false;
					}
				}
				sDescription = sDescription.substring(0, sDescription.length - 3) + "...";
				var sTruncatedMailBody = this._getDescriptionForShareInMail(oData, sDescription);
				return sTruncatedMailBody;
			}
			return sFullMailBody;
		}

	});

});