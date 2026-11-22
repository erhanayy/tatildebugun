import UIKit
import Capacitor

class AllTripXViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(PhotoGpsPlugin())
    }
}

