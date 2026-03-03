sap.ui.define([
	"sap/ui/core/format/DateFormat",
	"sap/ui/core/format/FileSizeFormat",
	"sap/ui/core/format/NumberFormat",
	"sap/ui/core/IconPool"
], function (DateFormat, FileSizeFormat, NumberFormat, IconPool) {
	"use strict";

	return {
		fnFormatCurrency_All: function (oAmount, oCurrency, oBool) {
			var oFormatter = new sap.ui.model.type.Currency({
				showMeasure: oBool
			});
			return oFormatter.formatValue([oAmount, oCurrency], "string");
		},
		fnFormatDate: function (sDateTime) {
			var d = DateFormat.getDateInstance({
				style: "medium",
				pattern: "dd.MM.yyyy"
			});
			var sInputDateTime = sDateTime.trim();
			var iYear = parseInt(sInputDateTime.substr(0, 4), 10);
			var iMonth = parseInt(sInputDateTime.substr(4, 2), 10) - 1;
			var iDay = parseInt(sInputDateTime.substr(6, 2), 10);
			var iHours = parseInt(sInputDateTime.substr(8, 2), 10);
			var iMinutes = parseInt(sInputDateTime.substr(10, 2), 10);
			var iSeconds = parseInt(sInputDateTime.substr(12, 2), 10);
			var oInputDate = new Date(Date.UTC(iYear, iMonth, iDay, iHours, iMinutes, iSeconds, 0));
			return d.format(oInputDate, false);
		},
		formatterUserIcon: function (o, U) {
			var u = {};
			var p = jQuery.sap.getModulePath("com.bosch.uib.rb0g.uib_central_ui") + "/img/home/placeholder.jpg";
			var t = this;
			var sPath = sap.ui.getCore().getModel("global").getData().SecondSource;
			var s = com.bosch.uib.rb0g.uib_central_ui.util.Formatter.getRelativeMediaSrc(o, U, sPath);
			var b = u[s];
			if (b !== null) {
				if (b) {
					return s;
				} else {
					return p;
				}
			}
			var S = function () {
				u[s] = true;
				t.setIcon(s);
				t.rerender();
			};
			var e = function () {
				u[s] = false;
			};
			com.bosch.uib.rb0g.uib_central_ui.util.Formatter.checkImageAvailabilityAsync(s, S, e);
			return p;
		},
		checkImageAvailabilityAsync: function (U, s, e) {
			jQuery.ajax({
				url: U,
				type: "GET",
				contentType: "image/jpeg",
				async: true,
				success: function (d, a, j) {
					if (d !== "" && d !== undefined) {
						s();
					} else {
						e();
					}
				},
				error: function (d, t, c) {
					e();
				}
			});
		},
		getRelativeMediaSrc: function (o, U, s) {
			return s + "/UserInfoCollection(SAP__Origin='" + o + "',UniqueName='" + U + "')/$value";
		},
		getRelativeMediaSrcAtt: function (m) {
			var u = "";
			if (m && typeof m === "string") {
				var l = document.createElement("a");
				l.href = m;
				u = (l.pathname.charAt(0) === "/") ? l.pathname : "/" + l.pathname;
			}
			return u;
		},
		formatFileSize_Att: function (v) {
			if (jQuery.isNumeric(v)) {
				return FileSizeFormat.getInstance({
					maxFractionDigits: 1,
					maxIntegerDigits: 3
				}).format(v);
			} else {
				return v;
			}
		},
		fnFormatTimezone: function () {
			var currentDate = new Date().toString(),
				strTimeZone, strValueReturn, _minutes;
			strTimeZone = "(" + currentDate.substr(25, 8) + ")";
			_minutes = strTimeZone.slice(-3);
			strValueReturn = [strTimeZone.slice(0, 7), _minutes].join(":");
			return strValueReturn;
		},
		fnFormatDateTime: function (sDateTime) {
			var oDateFormat = DateFormat.getDateInstance({
				style: "medium",
				pattern: "dd.MM.yyyy, HH:mm:ss"
			});
			var sInputDateTime = sDateTime.trim();
			var iYear = parseInt(sInputDateTime.substr(0, 4), 10);
			var iMonth = parseInt(sInputDateTime.substr(4, 2), 10) - 1;
			var iDay = parseInt(sInputDateTime.substr(6, 2), 10);
			var iHours = parseInt(sInputDateTime.substr(8, 2), 10);
			var iMinutes = parseInt(sInputDateTime.substr(10, 2), 10);
			var iSeconds = parseInt(sInputDateTime.substr(12, 2), 10);
			var oInputDate = new Date(Date.UTC(iYear, iMonth, iDay, iHours, iMinutes, iSeconds, 0));
			return oDateFormat.format(oInputDate, false);
		},
		fnFormatInstanceId: function (sInstanceId) {
			var sResult = "";
			if (sInstanceId) {
				var aParts = sInstanceId.split("-");
				if (aParts.length === 2) {
					sResult = aParts[1];
				}
			}
			return sResult;
		},
		fnFormatIptInstanceId: function (sInstanceId) {
			var sResult = "";
			if (sInstanceId) {
				var aParts = sInstanceId.split(".");
				if (aParts.length >= 4) {
					sResult = aParts[2];
				}
			}
			return sResult;
		},
		fnFormatIptPercent: function (sValue) {
			if (sValue === "") {
				return "";
			}
			var oFormatOptions = {
				decimals: 2,
				groupingSeparator: ".",
				decimalSeparator: ","
			};
			var oFloatFormat = NumberFormat.getFloatInstance(oFormatOptions);
			return oFloatFormat.format(sValue * 100) + " %";
		},
		fnFormatIptMoney: function (sValue, sUnit) {
			if (sValue === "") {
				return "";
			}
			var fnConvergentRound = function (fNumber) {
				var iRounded = Math.round(fNumber);
				if (fNumber - iRounded === 0.5) {
					if (iRounded % 2 === 0) {
						return iRounded;
					} else {
						return iRounded - 1;
					}
				} else {
					return iRounded;
				}
			};
			var oFormatOptions = {
				decimals: 2,
				groupingSeparator: ".",
				decimalSeparator: ","
			};
			var oFloatFormat = NumberFormat.getFloatInstance(oFormatOptions);
			var sSuffix = sUnit ? " " + sUnit : "";
			var fNumber = sValue > Number.MAX_SAFE_INTEGER ? fnConvergentRound(sValue) : sValue;
			return oFloatFormat.format(fNumber) + sSuffix;
		},
		fnFormatIptComments: function (aSteps) {
			var aResult = [];
			var oMapping = {
				INITIALIZED: "Inititalized",
				PREEXECUTED: "PREEXECUTED",
				EXECUTED_APPROVED: "Approved",
				EXECUTED_DENIED: "Denied",
				EXECUTED_WITHDRAWN: "Withdrawn",
				ALREADY_SATISFIED: "Satisfied"
			};
			var fnFormatStepApprover = function (oStep) {
				var sResult = "";
				var aApprovers;
				if (oStep.userGroupNames && oStep.userGroupNames.length > 0) {
					aApprovers = oStep.userGroupNames;
				}
				if (oStep.userNames && oStep.userNames.length > 0) {
					aApprovers = oStep.userNames;
				}
				if (oStep.executedByNames && oStep.executedByNames.length > 0) {
					aApprovers = oStep.executedByNames;
				}
				if (oStep.subSteps && oStep.subSteps.length > 1) {
					sResult = oStep.subSteps.length + " Approvers";
				} else {
					sResult = aApprovers[0];
				}
				return sResult;
			};
			var fnFormatStepStatus = function (oStep) {
				var iApproved = oStep.subSteps.reduce(function (c, item) {
					if (item.approvedCount === 1) {
						return c + 1;
					} else {
						return c;
					}
				}, 0);
				return oStep.executionStatus !== "PREEXECUTED" ? oMapping[oStep.executionStatus] : iApproved + "/" + oStep.minApprovalsNeeded;
			};
			var fnFormatSubStepApprover = function (oSubStep) {
				return oSubStep.lastExecutedByName ? oSubStep.lastExecutedByName : oSubStep.approver;
			};
			for (var i = 0; i < aSteps.length; i++) {
				var oStep = aSteps[i];
				aResult.push({
					Step: oStep.uniqueName,
					Approver: fnFormatStepApprover(oStep),
					Status: fnFormatStepStatus(oStep),
					WorkflowComments: oStep.comment
				});
				if (oStep.subSteps.length > 1) {
					for (var j = 0; j < oStep.subSteps.length; j++) {
						var oSubStep = oStep.subSteps[j];
						aResult.push({
							Step: "",
							Approver: fnFormatSubStepApprover(oSubStep),
							Status: oMapping[oSubStep.executionStatus],
							WorkflowComments: oSubStep.comment
						});
					}
				}
			}
			return aResult;
		},
		_fnFormatCreatedDate: function (oDate) {
			var sResult = "";
			if (!oDate) {
				return sResult;
			}
			var dd = oDate.getDate();
			var mm = oDate.getMonth() + 1;
			var yyyy = oDate.getFullYear();
			if (dd < 10) {
				dd = "0" + dd;
			}
			if (mm < 10) {
				mm = "0" + mm;
			}
			sResult = dd + "." + mm + "." + yyyy;
			return sResult;
		},
		fnFormatDateMode: function (bOutbox, oCreatedOn, oCompletedOn) {
			var sResult = "";
			if (bOutbox && oCompletedOn) {
				sResult = com.bosch.uib.rb0g.uib_central_ui.util.Formatter._fnFormatCreatedDate(oCompletedOn);
			} else {
				if (oCreatedOn) {
					sResult = com.bosch.uib.rb0g.uib_central_ui.util.Formatter._fnFormatCreatedDate(oCreatedOn);
				}
			}
			return sResult;
		},
		fnFormatDateTooltipMode: function (bOutbox, sCreatedDate, sCompletedDate) {
			var sResult = "";
			if (bOutbox && sCreatedDate) {
				sResult = sCompletedDate;
			} else {
				if (sCompletedDate) {
					sResult = sCreatedDate;
				}
			}
			return sResult;
		},
		fnStripHtmlTags: function (sString) {
			var rBreakLineParagraph = /<p><br\s*\/?><\/p>/g;
			var rBreakLine = /<br\s*\/?>/g;
			var rOpenBlock = /<(h[1-6]|p|ul|ol|li)[^>]*>/gi;
			var rCloseBlock = /<\/(h[1-6]|p|ul|ol|li)>/gi;
			var rTag = /<[^>]+>/g;
			var rBeginBreakLine = /^\s+/g;
			return sString.replace(rBreakLineParagraph, "\n").replace(rBreakLine, "\n").replace(rOpenBlock, "\n").replace(rCloseBlock, "").replace(
				rTag, "").replace(rBeginBreakLine, "");
		},
		formatAttachmentIcon: function (sMimeType) {
			return IconPool.getIconForMimeType(sMimeType);
		},
		fnFormatFragmentDate: function (sDate) {
			var oResultDate = sDate;
			if (typeof sDate === "string" || sDate instanceof String) {
				var sDateForObject = sDate;
				if (sDate.indexOf("Date(") !== -1) {
					var sExtractedMiliseconds = sDate.substring(sDate.indexOf("(") + 1, sDate.indexOf(")"));
					sDateForObject = parseInt(sExtractedMiliseconds, 10);
				}
				oResultDate = new Date(sDateForObject);
			}
			var oFormatOptions = {
				style: "medium"
			};
			var oLocale = sap.ui.getCore().getConfiguration().getLocale();
			var oDateFormatter = oLocale ? DateFormat.getDateTimeInstance(oFormatOptions, oLocale) : DateFormat.getDateTimeInstance(
				oFormatOptions);
			return oDateFormatter.format(oResultDate, false);
		}
	};
}, true);